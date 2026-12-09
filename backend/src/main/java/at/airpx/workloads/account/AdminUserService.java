package at.airpx.workloads.account;

import at.airpx.model.admin.AdminUserDTO;
import at.airpx.model.admin.CreateAdminUserRequest;
import java.util.Optional;
import java.util.List;

public interface AdminUserService {
    List<AdminUserDTO> findAllUsers();

    Optional<AdminUserDTO> createUser(CreateAdminUserRequest request);

    Optional<AdminUserDTO> changeRole(long userId, AccountRole role, long currentAdminId);

    boolean deleteUser(long userId, long currentAdminId);
}
