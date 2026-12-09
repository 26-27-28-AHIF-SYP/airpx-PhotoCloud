package at.airpx.api;

import at.airpx.model.admin.AdminUserDTO;
import at.airpx.workloads.account.AdminUserService;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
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
}
