package at.airpx.workloads.account;

import at.airpx.model.admin.AdminUserDTO;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;

@ApplicationScoped
public class AdminUserServiceImpl implements AdminUserService {
    private final AccountRepository accountRepository;

    public AdminUserServiceImpl(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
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
}
