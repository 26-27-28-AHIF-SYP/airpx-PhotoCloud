package at.airpx.workloads.album;

import at.airpx.model.album.AlbumDTO;
import at.airpx.workloads.account.AccountRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;
import at.airpx.workloads.picture.PictureService;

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
    public List<AlbumDTO> findAllAlbums(long ownerId) {
        return albumRepository.findAllAlbums(ownerId).stream().map(albumMapper::toDTO).toList();
    }

    @Transactional
    @Override
    public Optional<AlbumDTO> createAlbum(long ownerId, String name) {
        return accounts.findById(ownerId).map(owner -> {
            Album album = new Album();
            album.setName(name.strip());
            album.setCreatedAt(LocalDateTime.now());
            album.setOwner(owner);
            albumRepository.persist(album);
            return albumMapper.toDTO(album);
        });
    }

    @Override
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
