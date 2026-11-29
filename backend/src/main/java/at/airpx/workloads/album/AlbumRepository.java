package at.airpx.workloads.album;

import java.util.List;
import java.util.Optional;

public interface AlbumRepository {
    List<Album> findByOwnerId(long ownerId);

    Optional<Album> findByIdAndOwner(long albumId, long ownerId);

    void persist(Album album);
}
