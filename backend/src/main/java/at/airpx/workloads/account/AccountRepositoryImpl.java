package at.airpx.workloads.account;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import java.util.List;
import java.util.Optional;

@ApplicationScoped
public class AccountRepositoryImpl implements AccountRepository {

    private final EntityManager entityManager;

    public AccountRepositoryImpl(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Override
    public List<Account> findAll() {
        return entityManager
                .createQuery("select u from Account u order by u.id", Account.class)
                .getResultList();
    }

    @Override
    public Optional<Account> findByEmail(String email) {
        return entityManager
                .createQuery("select u from Account u where u.email = :email", Account.class)
                .setParameter("email", email)
                .getResultStream()
                .findFirst();
    }

    @Override
    public void persist(Account account) {
        entityManager.persist(account);
    }

    @Override
    public Optional<Account> findByUsername(String username) {
        return entityManager
                .createQuery("select u from Account u where u.username = :username", Account.class)
                .setParameter("username", username)
                .getResultStream()
                .findFirst();
    }

    @Override
    public Optional<Account> findById(long id) {
        return Optional.ofNullable(entityManager.find(Account.class, id));
    }

    @Override
    public long countByRole(AccountRole role) {
        return entityManager
                .createQuery("select count(a) from Account a where a.role = :role", Long.class)
                .setParameter("role", role)
                .getSingleResult();
    }

    @Override
    public boolean hasRelatedData(long accountId) {
        return (Boolean) entityManager
                .createNativeQuery("""
                        SELECT EXISTS (SELECT 1 FROM picture WHERE owner_id = :accountId)
                            OR EXISTS (SELECT 1 FROM album WHERE owner_id = :accountId)
                            OR EXISTS (SELECT 1 FROM album_permission WHERE account_id = :accountId)
                            OR EXISTS (
                                SELECT 1 FROM contact
                                WHERE account_id = :accountId OR contact_account_id = :accountId
                            )
                            OR EXISTS (SELECT 1 FROM account_tag WHERE account_id = :accountId)
                        """)
                .setParameter("accountId", accountId)
                .getSingleResult();
    }

    @Override
    @Transactional
    public void delete(Account account) {
        entityManager.remove(account);
    }
}
