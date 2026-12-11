package at.airpx.workloads.album;

import at.airpx.model.album.AlbumDTO;
import java.util.List;
import java.util.Optional;

public interface AlbumService {
    List<AlbumDTO> findAllAlbums(long accountId);

    AlbumDTO create(long accountId, String name);

    AlbumDTO rename(long accountId, long albumId, String name);

    void delete(long accountId, long albumId);

    void addPicture(long accountId, long albumId, long pictureId);

    void removePicture(long accountId, long albumId, long pictureId);

    Optional<AlbumDTO> createAlbum(long ownerId, String name);

    boolean deleteAlbum(long ownerId, long albumId, Long moveToAlbumId);
}
