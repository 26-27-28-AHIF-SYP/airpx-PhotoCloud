package at.airpx.workloads.account;

import at.airpx.model.admin.AdminUserDTO;
import java.util.List;

public interface AdminUserService {
    List<AdminUserDTO> findAllUsers();
}
