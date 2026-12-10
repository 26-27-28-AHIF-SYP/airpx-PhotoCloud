package at.airpx.api;

import at.airpx.model.admin.AdminUserDTO;
import at.airpx.model.admin.ChangeAdminUserRoleRequest;
import at.airpx.model.admin.CreateAdminUserRequest;
import at.airpx.model.error.ErrorResponse;
import at.airpx.workloads.account.AdminUserConflictException;
import at.airpx.workloads.account.AdminUserService;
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
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.core.UriInfo;
import java.net.URI;
import java.util.List;

@Path("/api/admin/users")
@Produces(MediaType.APPLICATION_JSON)
public class AdminResource {
    private final AdminUserService adminUserService;

    public AdminResource(AdminUserService adminUserService) {
        this.adminUserService = adminUserService;
    }

    @GET
    public List<AdminUserDTO> listUsers() {
        return adminUserService.findAllUsers();
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    public Response createUser(@Valid @NotNull CreateAdminUserRequest request, @Context UriInfo uriInfo) {
        return adminUserService
                .createUser(request)
                .map(user -> Response.created(userUri(uriInfo, user.id()))
                        .entity(user)
                        .build())
                .orElseGet(() -> error(Response.Status.CONFLICT, "username or email already exists"));
    }

    @PUT
    @Path("/{userId}/role")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response changeRole(
            @PathParam("userId") long userId,
            @Valid @NotNull ChangeAdminUserRoleRequest request,
            @Context SecurityContext security) {
        try {
            return adminUserService
                    .changeRole(userId, request.role(), currentAdminId(security))
                    .map(Response::ok)
                    .map(Response.ResponseBuilder::build)
                    .orElseGet(() -> error(Response.Status.NOT_FOUND, "user not found"));
        } catch (AdminUserConflictException exception) {
            return error(Response.Status.CONFLICT, exception.getMessage());
        }
    }

    @DELETE
    @Path("/{userId}")
    public Response deleteUser(@PathParam("userId") long userId, @Context SecurityContext security) {
        try {
            return adminUserService.deleteUser(userId, currentAdminId(security))
                    ? Response.noContent().build()
                    : error(Response.Status.NOT_FOUND, "user not found");
        } catch (AdminUserConflictException exception) {
            return error(Response.Status.CONFLICT, exception.getMessage());
        }
    }

    private static URI userUri(UriInfo uriInfo, Long userId) {
        return uriInfo.getAbsolutePathBuilder().path(String.valueOf(userId)).build();
    }

    private static long currentAdminId(SecurityContext security) {
        return Long.parseLong(security.getUserPrincipal().getName());
    }

    private static Response error(Response.Status status, String message) {
        return Response.status(status)
                .entity(new ErrorResponse(message))
                .type(MediaType.APPLICATION_JSON)
                .build();
    }
}
