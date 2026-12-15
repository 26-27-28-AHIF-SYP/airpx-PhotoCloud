package at.airpx.model.admin;

import at.airpx.workloads.account.AccountRole;
import java.time.LocalDateTime;

public record AdminUserDTO(Long id, String username, String email, AccountRole role, LocalDateTime createdAt) {}
