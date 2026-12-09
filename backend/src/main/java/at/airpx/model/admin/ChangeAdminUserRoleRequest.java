package at.airpx.model.admin;

import at.airpx.workloads.account.AccountRole;
import jakarta.validation.constraints.NotNull;

public record ChangeAdminUserRoleRequest(@NotNull AccountRole role) {}
