package at.airpx.workloads.picture;

import at.airpx.model.picture.PictureDTO;
import at.airpx.workloads.album.Album;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;

@ApplicationScoped
public class PictureMapper {
    public PictureDTO toDTO(Picture picture) {
        return toDTO(picture, picture.getAlbums().stream().map(Album::getId).toList());
    }

    public PictureDTO toDTO(Picture picture, List<Long> albumIds) {
        return new PictureDTO(
                picture.getId(),
                picture.getSha256(),
                picture.getFilename(),
                picture.getCapturedAt(),
                picture.getSize(),
                picture.getMimeType(),
                albumIds);
    }
}
