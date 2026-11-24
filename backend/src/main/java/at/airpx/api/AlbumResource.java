package at.airpx.api;

import at.airpx.model.album.AlbumDTO;
import at.airpx.model.album.AlbumRequest;
import at.airpx.model.album.CreateAlbumRequest;
import at.airpx.model.error.ErrorResponse;
import at.airpx.workloads.album.AlbumNotFoundException;
import at.airpx.workloads.album.AlbumService;
import at.airpx.workloads.album.PictureNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.core.UriInfo;
import java.net.URI;

@Path("/api/albums")
@Produces(MediaType.APPLICATION_JSON)
public class AlbumResource {

    private final AlbumService albumService;

    public AlbumResource(AlbumService albumService) {
        this.albumService = albumService;
    }

    @GET
    public Response getAlbums(@Context SecurityContext security) {
        return Response.ok(albumService.findAllAlbums(accountId(security))).build();
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    public Response createAlbum(
            @Valid @NotNull CreateAlbumRequest request,
            @Context SecurityContext security,
            @Context UriInfo uriInfo) {
        return albumService.createAlbum(accountId(security), request.name())
                .map(album -> created(album, uriInfo))
                .orElseGet(() -> error(Response.Status.UNAUTHORIZED, "authenticated account not found"));
    }

    @PUT
    @Path("/{albumId}")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response rename(
            @PathParam("albumId") long albumId,
            @Valid @NotNull AlbumRequest request,
            @Context SecurityContext security) {
        try {
            return Response.ok(albumService.rename(accountId(security), albumId, request.name().strip()))
                    .build();
        } catch (AlbumNotFoundException exception) {
            return error(Response.Status.NOT_FOUND, "album not found");
        }
    }

    @DELETE
    @Path("/{albumId}")
    public Response deleteAlbum(
            @PathParam("albumId") long albumId,
            @QueryParam("moveToAlbumId") Long moveToAlbumId,
            @Context SecurityContext security) {
        try {
            return albumService.deleteAlbum(accountId(security), albumId, moveToAlbumId)
                    ? Response.noContent().build()
                    : error(Response.Status.NOT_FOUND, "album not found");
        } catch (IllegalArgumentException exception) {
            return error(Response.Status.BAD_REQUEST, exception.getMessage());
        }
    }

    @POST
    @Path("/{albumId}/pictures/{pictureId}")
    public Response addPicture(
            @PathParam("albumId") long albumId,
            @PathParam("pictureId") long pictureId,
            @Context SecurityContext security) {
        try {
            albumService.addPicture(accountId(security), albumId, pictureId);
            return Response.noContent().build();
        } catch (AlbumNotFoundException exception) {
            return error(Response.Status.NOT_FOUND, "album not found");
        } catch (PictureNotFoundException exception) {
            return error(Response.Status.NOT_FOUND, "picture not found");
        }
    }

    @DELETE
    @Path("/{albumId}/pictures/{pictureId}")
    public Response removePicture(
            @PathParam("albumId") long albumId,
            @PathParam("pictureId") long pictureId,
            @Context SecurityContext security) {
        try {
            albumService.removePicture(accountId(security), albumId, pictureId);
            return Response.noContent().build();
        } catch (AlbumNotFoundException exception) {
            return error(Response.Status.NOT_FOUND, "album not found");
        } catch (PictureNotFoundException exception) {
            return error(Response.Status.NOT_FOUND, "picture not found");
        }
    }

    private static long accountId(SecurityContext security) {
        return Long.parseLong(security.getUserPrincipal().getName());
    }

    private static Response created(AlbumDTO album, UriInfo uriInfo) {
        URI location = uriInfo.getAbsolutePathBuilder()
                .path(String.valueOf(album.id()))
                .build();
        return Response.created(location).entity(album).build();
    }

    private static Response error(Response.Status status, String message) {
        return Response.status(status)
                .entity(new ErrorResponse(message))
                .type(MediaType.APPLICATION_JSON)
                .build();
    }
}
