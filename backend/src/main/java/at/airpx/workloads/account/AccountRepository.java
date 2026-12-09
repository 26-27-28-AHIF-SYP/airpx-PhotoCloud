package at.airpx.workloads.account;

import java.util.Optional;
import java.util.List;

public interface AccountRepository {
    List<Account> findAll();

    Optional<Account> findByEmail(String email);

    Optional<Account> findByUsername(String username);

    Optional<Account> findById(long id);

    long countByRole(AccountRole role);

    boolean hasRelatedData(long accountId);

    void delete(Account account);

    void persist(Account account);
}
