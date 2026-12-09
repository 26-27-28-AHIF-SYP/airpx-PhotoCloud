package at.airpx.workloads.album;

import at.airpx.model.album.AlbumDTO;
import java.util.Optional;
import java.util.List;

public interface AlbumService {
    List<AlbumDTO> findAllAlbums(long ownerId);

    Optional<AlbumDTO> createAlbum(long ownerId, String name);

    boolean deleteAlbum(long ownerId, long albumId, Long moveToAlbumId);
}
