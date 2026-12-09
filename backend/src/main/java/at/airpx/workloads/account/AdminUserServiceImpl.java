package at.airpx.workloads.account;

import at.airpx.model.admin.AdminUserDTO;
import at.airpx.model.admin.CreateAdminUserRequest;
import jakarta.transaction.Transactional;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@ApplicationScoped
public class AdminUserServiceImpl implements AdminUserService {
    private final AccountRepository accountRepository;
    private final AuthService authService;

    public AdminUserServiceImpl(AccountRepository accountRepository, AuthService authService) {
        this.accountRepository = accountRepository;
        this.authService = authService;
    }

    @Override
    public List<AdminUserDTO> findAllUsers() {
        return accountRepository.findAll().stream()
                .map(account -> new AdminUserDTO(
                        account.getId(),
                        account.getUsername(),
                        account.getEmail(),
                        account.getRole(),
                        account.getCreatedAt()))
                .toList();
    }

    @Transactional
    @Override
    public Optional<AdminUserDTO> createUser(CreateAdminUserRequest request) {
        String username = request.username().strip();
        String email = request.email().strip().toLowerCase(Locale.ROOT);
        if (authService.register(username, email, request.password()).isEmpty()) return Optional.empty();

        Account account = accountRepository
                .findByEmail(email)
                .orElseThrow(() -> new IllegalStateException("newly registered account could not be found"));
        account.setRole(request.role());
        return Optional.of(toDTO(account));
    }

    @Transactional
    @Override
    public Optional<AdminUserDTO> changeRole(long userId, AccountRole role, long currentAdminId) {
        Account account = accountRepository.findById(userId).orElse(null);
        if (account == null) return Optional.empty();
        if (account.getId() == currentAdminId) {
            throw new AdminUserConflictException("the signed-in administrator cannot change their own role");
        }
        if (account.getRole() == AccountRole.ADMIN
                && role != AccountRole.ADMIN
                && accountRepository.countByRole(AccountRole.ADMIN) <= 1) {
            throw new AdminUserConflictException("the last administrator cannot be demoted");
        }
        if (account.getRole() != role) {
            account.setRole(role);
            authService.revokeSessionsForAccount(userId);
        }
        return Optional.of(toDTO(account));
    }

    @Transactional
    @Override
    public boolean deleteUser(long userId, long currentAdminId) {
        Account account = accountRepository.findById(userId).orElse(null);
        if (account == null) return false;
        if (account.getId() == currentAdminId) {
            throw new AdminUserConflictException("the signed-in administrator cannot delete their own account");
        }
        if (account.getRole() == AccountRole.ADMIN
                && accountRepository.countByRole(AccountRole.ADMIN) <= 1) {
            throw new AdminUserConflictException("the last administrator cannot be deleted");
        }
        if (accountRepository.hasRelatedData(userId)) {
            throw new AdminUserConflictException("account cannot be deleted while it has photos, albums, or related data");
        }
        accountRepository.delete(account);
        authService.revokeSessionsForAccount(userId);
        return true;
    }

    private static AdminUserDTO toDTO(Account account) {
        return new AdminUserDTO(
                account.getId(),
                account.getUsername(),
                account.getEmail(),
                account.getRole(),
                account.getCreatedAt());
    }
}
