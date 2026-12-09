package at.airpx.workloads.album;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import java.util.List;
import java.util.Optional;

@ApplicationScoped
public class AlbumRepositoryImpl implements AlbumRepository {
    private final EntityManager entityManager;

    public AlbumRepositoryImpl(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Override
    public List<Album> findAllAlbums(long ownerId) {
        return entityManager
                .createQuery("select a from Album a where a.owner.id = :ownerId order by a.createdAt, a.id", Album.class)
                .setParameter("ownerId", ownerId)
                .getResultList();
    }

    @Override
    public Optional<Album> findByIdAndOwner(long albumId, long ownerId) {
        return entityManager
                .createQuery("select a from Album a where a.id = :albumId and a.owner.id = :ownerId", Album.class)
                .setParameter("albumId", albumId)
                .setParameter("ownerId", ownerId)
                .getResultStream()
                .findFirst();
    }

    @Override
    public List<Long> findPictureIdsByAlbumIdAndOwner(long albumId, long ownerId) {
        return entityManager
                .createQuery(
                        "select picture.id from Album album join album.pictures picture "
                                + "where album.id = :albumId and album.owner.id = :ownerId "
                                + "and picture.owner.id = :ownerId",
                        Long.class)
                .setParameter("albumId", albumId)
                .setParameter("ownerId", ownerId)
                .getResultList();
    }

    @Override
    @Transactional
    public boolean movePicturesAndDeleteOwned(long albumId, long targetAlbumId, long ownerId) {
        Album source = findByIdAndOwner(albumId, ownerId).orElse(null);
        Album target = findByIdAndOwner(targetAlbumId, ownerId).orElse(null);
        if (source == null || target == null || source.getId().equals(target.getId())) return false;

        entityManager
                .createNativeQuery("""
                        INSERT INTO album_pictures (album_id, picture_id)
                        SELECT :targetAlbumId, picture_id
                        FROM album_pictures
                        WHERE album_id = :sourceAlbumId
                        ON CONFLICT DO NOTHING
                        """)
                .setParameter("targetAlbumId", targetAlbumId)
                .setParameter("sourceAlbumId", albumId)
                .executeUpdate();
        entityManager.remove(source);
        return true;
    }

    @Override
    @Transactional
    public boolean deleteOwned(long albumId, long ownerId) {
        Album album = findByIdAndOwner(albumId, ownerId).orElse(null);
        if (album == null) return false;
        entityManager.remove(album);
        return true;
    }

    @Override
    @Transactional
    public void persist(Album album) {
        entityManager.persist(album);
    }
}
