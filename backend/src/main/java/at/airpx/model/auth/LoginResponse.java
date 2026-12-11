package at.airpx.model.auth;

import at.airpx.workloads.account.AccountRole;
import java.time.Instant;

public record LoginResponse(
        String accessToken, String tokenType, Instant expiresAt, String username, String email, AccountRole role) {}
