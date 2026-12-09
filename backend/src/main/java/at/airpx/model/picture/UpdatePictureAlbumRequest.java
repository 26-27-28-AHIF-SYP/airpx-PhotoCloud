package at.airpx.model.picture;

import jakarta.validation.constraints.NotNull;

public record UpdatePictureAlbumRequest(@NotNull PictureAlbumOperation operation, Long albumId) {}
