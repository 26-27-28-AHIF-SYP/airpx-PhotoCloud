package at.airpx.model.picture;

import java.time.Instant;
import java.util.List;

public record PictureDTO(
        Long id, String sha256, String filename, Instant capturedAt, long size, String mimeType, List<Long> albumIds) {
    public PictureDTO {
        albumIds = List.copyOf(albumIds);
    }
}
