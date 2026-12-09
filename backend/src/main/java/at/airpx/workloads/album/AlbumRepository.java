package at.airpx.workloads.album;

import java.util.List;
import java.util.Optional;

public interface AlbumRepository {
    List<Album> findAllAlbums(long ownerId);

    Optional<Album> findByIdAndOwner(long albumId, long ownerId);

    List<Long> findPictureIdsByAlbumIdAndOwner(long albumId, long ownerId);

    boolean movePicturesAndDeleteOwned(long albumId, long targetAlbumId, long ownerId);

    boolean deleteOwned(long albumId, long ownerId);

    void persist(Album album);
}
