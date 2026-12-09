package at.airpx.api;

import at.airpx.workloads.album.AlbumService;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;

@Path("/api/albums")
@Produces(MediaType.APPLICATION_JSON)
public class AlbumResource {

    private final AlbumService albumService;

    public AlbumResource(AlbumService albumService) {
        this.albumService = albumService;
    }

    @GET
    public Response getAlbums(@Context SecurityContext security) {
        long ownerId = Long.parseLong(security.getUserPrincipal().getName());
        return Response.ok(albumService.findAllAlbums(ownerId)).build();
    }
}
