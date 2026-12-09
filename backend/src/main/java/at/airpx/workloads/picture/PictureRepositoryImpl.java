package at.airpx.workloads.picture;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import jakarta.transaction.Transactional;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.StringJoiner;

@ApplicationScoped
public class PictureRepositoryImpl implements PictureRepository {
    private static final int DELETE_BATCH_SIZE = 500;

    private final EntityManager em;

    public PictureRepositoryImpl(EntityManager em) {
        this.em = em;
    }

    @Override
    public Picture findByHash(long accountId, String hash) {
        return em.createQuery("select p from Picture p where p.owner.id = :account and p.sha256 = :hash", Picture.class)
                .setParameter("account", accountId)
                .setParameter("hash", hash)
                .getResultStream()
                .findFirst()
                .orElse(null);
    }

    @Override
    public Set<String> existingHashes(long accountId, List<String> hashes) {
        if (hashes.isEmpty()) return Set.of();
        return Set.copyOf(em.createQuery(
                        "select p.sha256 from Picture p where p.owner.id = :account and p.sha256 in :hashes",
                        String.class)
                .setParameter("account", accountId)
                .setParameter("hashes", hashes)
                .getResultList());
    }

    @Override
    public List<Picture> findByOwnerId(long ownerId, int offset, int limit) {
        return em.createQuery(
                        "select p from Picture p where p.owner.id = :owner "
                                + "order by p.capturedAt desc nulls last, p.id",
                        Picture.class)
                .setParameter("owner", ownerId)
                .setFirstResult(offset)
                .setMaxResults(limit)
                .getResultList();
    }

    @Override
    public Map<Long, List<Long>> findAlbumIdsByPictureIds(List<Long> pictureIds, long ownerId) {
        if (pictureIds.isEmpty()) return Map.of();

        List<Object[]> rows = em.createQuery(
                        """
                        select picture.id, album.id
                        from Picture picture join picture.albums album
                        where picture.id in :pictureIds
                          and picture.owner.id = :ownerId
                          and album.owner.id = :ownerId
                        """,
                        Object[].class)
                .setParameter("pictureIds", pictureIds)
                .setParameter("ownerId", ownerId)
                .getResultList();
        Map<Long, List<Long>> albumIdsByPicture = new HashMap<>();
        for (Object[] row : rows) {
            albumIdsByPicture
                    .computeIfAbsent((Long) row[0], ignored -> new ArrayList<>())
                    .add((Long) row[1]);
        }
        return albumIdsByPicture;
    }

    @Override
    public long countByOwnerId(long ownerId) {
        return em.createQuery("select count(p) from Picture p where p.owner.id = :owner", Long.class)
                .setParameter("owner", ownerId)
                .getSingleResult();
    }

    @Override
    public Optional<Picture> findById(long pictureId) {
        return Optional.ofNullable(em.find(Picture.class, pictureId));
    }

    @Override
    public Optional<Picture> findByIdAndOwner(long pictureId, long ownerId) {
        return em.createQuery(
                        "select p from Picture p where p.id = :pictureId and p.owner.id = :ownerId", Picture.class)
                .setParameter("pictureId", pictureId)
                .setParameter("ownerId", ownerId)
                .getResultStream()
                .findFirst();
    }

    @Override
    public List<Picture> findByIdsAndOwner(List<Long> pictureIds, long ownerId) {
        if (pictureIds.isEmpty()) return List.of();
        return em.createQuery(
                        "select p from Picture p where p.id in :pictureIds and p.owner.id = :ownerId", Picture.class)
                .setParameter("pictureIds", pictureIds)
                .setParameter("ownerId", ownerId)
                .getResultList();
    }

    @Override
    @Transactional
    public void deleteAllOwned(List<Long> pictureIds, long ownerId) {
        if (pictureIds.isEmpty()) return;
        List<Picture> ownedPictures = findByIdsAndOwner(pictureIds, ownerId);
        if (ownedPictures.isEmpty()) return;
        List<Long> ownedIds = ownedPictures.stream().map(Picture::getId).toList();
        for (int start = 0; start < ownedIds.size(); start += DELETE_BATCH_SIZE) {
            List<Long> batch = ownedIds.subList(start, Math.min(start + DELETE_BATCH_SIZE, ownedIds.size()));
            em.createQuery("update Account a set a.profilePicture = null where a.profilePicture.id in :pictureIds")
                    .setParameter("pictureIds", batch)
                    .executeUpdate();
            deletePictureRelations("album_pictures", batch);
            deletePictureRelations("picture_metadata", batch);
            deletePictureRelations("picture_face_recognitions", batch);
            deletePictureRelations("picture_tag", batch);
        }
        ownedPictures.forEach(em::remove);
    }

    private void deletePictureRelations(String table, List<Long> pictureIds) {
        StringJoiner parameters = new StringJoiner(", ");
        for (int index = 0; index < pictureIds.size(); index++) {
            parameters.add(":picture" + index);
        }
        Query query = em.createNativeQuery("DELETE FROM " + table + " WHERE picture_id IN (" + parameters + ")");
        for (int index = 0; index < pictureIds.size(); index++) {
            query.setParameter("picture" + index, pictureIds.get(index));
        }
        query.executeUpdate();
    }

    @Override
    public boolean canRead(long pictureId, long accountId) {
        Long count = em.createQuery("""
                        select count(permission) from AlbumPermission permission
                        join permission.album album
                        join album.pictures picture
                        where permission.account.id = :account
                          and permission.canRead = true
                          and picture.id = :picture
                        """, Long.class)
                .setParameter("account", accountId)
                .setParameter("picture", pictureId)
                .getSingleResult();
        return count > 0;
    }

    @Override
    public void persist(Picture picture) {
        em.persist(picture);
    }
}
