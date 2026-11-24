package at.airpx.workloads.album;

import at.airpx.model.album.AlbumDTO;
import at.airpx.workloads.account.AccountRepository;
import at.airpx.workloads.picture.PictureService;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import java.util.List;
import java.util.Optional;

@ApplicationScoped
public class AlbumServiceImpl implements AlbumService {
    private final AlbumRepository albumRepository;
    private final AlbumMapper albumMapper;
    private final AccountRepository accounts;
    private final PictureService pictures;

    public AlbumServiceImpl(
            AlbumRepository albumRepository,
            AlbumMapper albumMapper,
            AccountRepository accounts,
            PictureService pictures) {
        this.albumRepository = albumRepository;
        this.albumMapper = albumMapper;
        this.accounts = accounts;
        this.pictures = pictures;
    }

    @Override
    public List<AlbumDTO> findAllAlbums(long accountId) {
        return albumRepository.findVisibleTo(accountId).stream()
                .map(albumMapper::toDTO)
                .toList();
    }

    @Transactional
    @Override
    public Optional<AlbumDTO> createAlbum(long ownerId, String name) {
        return accounts.findById(ownerId).map(owner -> {
            Album album = new Album(name.strip(), owner);
            albumRepository.persist(album);
            return albumMapper.toDTO(album);
        });
    }

    @Transactional
    @Override
    public AlbumDTO rename(long accountId, long albumId, String name) {
        if (!albumRepository.canRename(albumId, accountId)) throw new AlbumNotFoundException();
        Album album = albumRepository.findById(albumId).orElseThrow(AlbumNotFoundException::new);
        album.setName(name.strip());
        return albumMapper.toDTO(album);
    }

    @Override
    public boolean deleteAlbum(long ownerId, long albumId, Long moveToAlbumId) {
        Album album = albumRepository.findById(albumId).orElse(null);
        if (album == null || !albumRepository.canDelete(albumId, ownerId)) return false;

        if (moveToAlbumId != null) {
            if (!album.getOwner().getId().equals(ownerId)) {
                throw new IllegalArgumentException("only the album owner can move its pictures");
            }
            if (moveToAlbumId == albumId
                    || albumRepository.findByIdAndOwner(moveToAlbumId, ownerId).isEmpty()) {
                throw new IllegalArgumentException("move target must be another album owned by this account");
            }
            return albumRepository.movePicturesAndDeleteOwned(albumId, moveToAlbumId, ownerId);
        }

        if (!album.getOwner().getId().equals(ownerId)) {
            return albumRepository.deleteById(albumId);
        }

        List<Long> pictureIds = albumRepository.findPictureIdsByAlbumIdAndOwner(albumId, ownerId);
        pictures.deleteOwned(ownerId, pictureIds);
        return albumRepository.deleteOwned(albumId, ownerId);
    }

    @Transactional
    @Override
    public void addPicture(long accountId, long albumId, long pictureId) {
        if (!albumRepository.canAdd(albumId, accountId)) throw new AlbumNotFoundException();
        Album album = albumRepository.findById(albumId).orElseThrow(AlbumNotFoundException::new);
        var picture =
                albumRepository.findPictureOwnedBy(pictureId, accountId).orElseThrow(PictureNotFoundException::new);
        album.addPicture(picture);
    }

    @Transactional
    @Override
    public void removePicture(long accountId, long albumId, long pictureId) {
        if (!albumRepository.canAdd(albumId, accountId)) throw new AlbumNotFoundException();
        Album album = albumRepository.findById(albumId).orElseThrow(AlbumNotFoundException::new);
        var picture =
                albumRepository.findPictureOwnedBy(pictureId, accountId).orElseThrow(PictureNotFoundException::new);
        album.removePicture(picture);
    }
}
