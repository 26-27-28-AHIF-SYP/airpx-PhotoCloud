package at.airpx.workloads.album;

import at.airpx.model.album.AlbumDTO;
import at.airpx.workloads.account.AccountRepository;
import at.airpx.workloads.picture.PictureService;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@ApplicationScoped
public class AlbumServiceImpl implements AlbumService {
    private final AlbumRepository albumRepository;
    private final AlbumMapper albumMapper;
    private final AccountRepository accountRepository;
    private final PictureService pictures;

    public AlbumServiceImpl(
            AlbumRepository albumRepository,
            AlbumMapper albumMapper,
            AccountRepository accountRepository,
            PictureService pictures) {
        this.albumRepository = albumRepository;
        this.albumMapper = albumMapper;
        this.accountRepository = accountRepository;
        this.pictures = pictures;
    }

    @Override
    public List<AlbumDTO> findAllAlbums(long accountId) {
        return albumRepository.findByOwnerId(accountId).stream()
                .map(albumMapper::toDTO)
                .toList();
    }

    @Override
    @Transactional
    public AlbumDTO create(long accountId, String name) {
        var owner = accountRepository.findById(accountId).orElseThrow(AlbumNotFoundException::new);
        Album album = new Album(name, owner);
        albumRepository.persist(album);
        return albumMapper.toDTO(album);
    }

    @Override
    @Transactional
    public AlbumDTO rename(long accountId, long albumId, String name) {
        if (!albumRepository.canRename(albumId, accountId)) throw new AlbumNotFoundException();
        Album album = albumRepository.findById(albumId).orElseThrow(AlbumNotFoundException::new);
        album.setName(name);
        return albumMapper.toDTO(album);
    }

    @Override
    @Transactional
    public void delete(long accountId, long albumId) {
        if (!albumRepository.canDelete(albumId, accountId)) throw new AlbumNotFoundException();
        albumRepository.delete(albumRepository.findById(albumId).orElseThrow(AlbumNotFoundException::new));
    }

    @Override
    @Transactional
    public void addPicture(long accountId, long albumId, long pictureId) {
        if (!albumRepository.canAdd(albumId, accountId)) throw new AlbumNotFoundException();
        Album album = albumRepository.findById(albumId).orElseThrow(AlbumNotFoundException::new);
        var picture =
                albumRepository.findPictureOwnedBy(pictureId, accountId).orElseThrow(PictureNotFoundException::new);
        album.addPicture(picture);
    }

    @Override
    @Transactional
    public void removePicture(long accountId, long albumId, long pictureId) {
        if (!albumRepository.canAdd(albumId, accountId)) throw new AlbumNotFoundException();
        Album album = albumRepository.findById(albumId).orElseThrow(AlbumNotFoundException::new);
        var picture =
                albumRepository.findPictureOwnedBy(pictureId, accountId).orElseThrow(PictureNotFoundException::new);
        album.removePicture(picture);
    }

    @Override
    @Transactional
    public Optional<AlbumDTO> createAlbum(long ownerId, String name) {
        return accountRepository.findById(ownerId).map(owner -> {
            Album album = new Album();
            album.setName(name.strip());
            album.setCreatedAt(LocalDateTime.now());
            album.setOwner(owner);
            albumRepository.persist(album);
            return albumMapper.toDTO(album);
        });
    }

    @Override
    @Transactional
    public boolean deleteAlbum(long ownerId, long albumId, Long moveToAlbumId) {
        if (albumRepository.findByIdAndOwner(albumId, ownerId).isEmpty()) return false;
        if (moveToAlbumId != null) {
            if (moveToAlbumId == albumId
                    || albumRepository.findByIdAndOwner(moveToAlbumId, ownerId).isEmpty()) {
                throw new IllegalArgumentException("move target must be another album owned by this account");
            }
            return albumRepository.movePicturesAndDeleteOwned(albumId, moveToAlbumId, ownerId);
        }

        List<Long> pictureIds = albumRepository.findPictureIdsByAlbumIdAndOwner(albumId, ownerId);
        pictures.deleteOwned(ownerId, pictureIds);
        return albumRepository.deleteOwned(albumId, ownerId);
    }
}
