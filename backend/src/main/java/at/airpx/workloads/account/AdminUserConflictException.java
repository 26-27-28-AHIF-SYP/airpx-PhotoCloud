package at.airpx.workloads.account;

public class AdminUserConflictException extends RuntimeException {
    public AdminUserConflictException(String message) {
        super(message);
    }
}
