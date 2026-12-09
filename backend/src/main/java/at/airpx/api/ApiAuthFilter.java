package at.airpx.api;

import at.airpx.model.error.ErrorResponse;
import at.airpx.workloads.account.AccountRole;
import at.airpx.workloads.account.AuthService;
import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.ext.Provider;
import java.security.Principal;
import java.util.Set;

@Provider
@Priority(Priorities.AUTHENTICATION)
public class ApiAuthFilter implements ContainerRequestFilter {
    private static final Set<String> PROTECTED_PATHS = Set.of("api/albums", "api/admin", "api/pictures", "api/tags");

    private final AuthService authService;

    public ApiAuthFilter(AuthService authService) {
        this.authService = authService;
    }

    @Override
    public void filter(ContainerRequestContext request) {
        String requestPath = request.getUriInfo().getPath();
        String path = requestPath.startsWith("/") ? requestPath.substring(1) : requestPath;
        boolean protectedPath =
                PROTECTED_PATHS.stream().anyMatch(base -> path.equals(base) || path.startsWith(base + "/"));
        if (!protectedPath) return;

        String header = request.getHeaderString("Authorization");
        if (header == null || !header.startsWith("Bearer ") || header.length() == 7) {
            request.abortWith(unauthorized());
            return;
        }

        String token = header.substring(7);
        var accountId = authService.authenticatedAccountId(token);
        var role = authService.authenticatedRole(token);
        if (accountId.isEmpty() || role.isEmpty()) {
            request.abortWith(unauthorized());
            return;
        }

        boolean adminPath = path.equals("api/admin") || path.startsWith("api/admin/");
        if (adminPath && role.get() != AccountRole.ADMIN) {
            request.abortWith(forbidden());
            return;
        }

        boolean secure = request.getSecurityContext().isSecure();
        AccountRole authenticatedRole = role.get();
        request.setSecurityContext(new SecurityContext() {
            @Override
            public Principal getUserPrincipal() {
                return () -> accountId.get().toString();
            }

            @Override
            public boolean isUserInRole(String role) {
                return authenticatedRole.name().equals(role);
            }

            @Override
            public boolean isSecure() {
                return secure;
            }

            @Override
            public String getAuthenticationScheme() {
                return "Bearer";
            }
        });
    }

    private static Response forbidden() {
        return Response.status(Response.Status.FORBIDDEN)
                .entity(new ErrorResponse("administrator role required"))
                .type(MediaType.APPLICATION_JSON)
                .build();
    }

    private static Response unauthorized() {
        return Response.status(Response.Status.UNAUTHORIZED)
                .entity(new ErrorResponse("authentication required"))
                .type(MediaType.APPLICATION_JSON)
                .build();
    }
}
