import { type CSSProperties, useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Photo } from '../types';
import { motion } from 'motion/react';
import { BookOpen, CalendarDays, ImagePlus, MapPin, MessageCircle } from 'lucide-react';

interface BookshelfProps {
  onSelectPhoto: (photo: Photo) => void;
}

const BOOKS_PER_SHELF = 14;
const MAX_STRESS_BOOKS = 180;

export default function Bookshelf({ onSelectPhoto }: BookshelfProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isStressMode, setIsStressMode] = useState(false);

  useEffect(() => {
    const stressPhotos = getStressPhotos();
    if (stressPhotos) {
      setPhotos(stressPhotos);
      setLoading(false);
      setError('');
      setIsStressMode(true);
      return;
    }

    const q = query(collection(db, 'photos'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const photoData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Photo[];
        setPhotos(photoData);
        setLoading(false);
        setError('');
        setIsStressMode(false);
      },
      () => {
        setError('照片暂时没有加载出来，请稍后刷新。');
        setLoading(false);
        setIsStressMode(false);
      }
    );

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <section className="gallery-board">
        <div className="board-heading">
          <div>
            <span className="eyebrow">正在整理</span>
            <h1>正在整理书架</h1>
          </div>
        </div>
        <div className="memory-shelf loading-shelf" aria-label="照片加载中">
          {Array.from({ length: BOOKS_PER_SHELF }).map((_, index) => (
            <div
              key={index}
              className="book-skeleton"
              style={{ height: `${170 + (index % 5) * 18}px` }}
            />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="empty-gallery bookshelf-state">
        <MessageCircle size={32} />
        <h2>照片没有加载成功</h2>
        <p>{error}</p>
        <PreviewShelf />
      </section>
    );
  }

  if (photos.length === 0) {
    return (
      <section className="empty-gallery bookshelf-state">
        <ImagePlus size={36} />
        <h2>书架还空着</h2>
        <p>上传第一张照片后，它会被装订成一本可以展开的回忆书。</p>
        <PreviewShelf />
      </section>
    );
  }

  const shelves = chunkPhotos<Photo>(photos, BOOKS_PER_SHELF);

  return (
    <section className="gallery-board">
      <div className="board-heading">
        <div>
          <span className="eyebrow">回忆藏书</span>
          <h1>回忆书架</h1>
          <p>{photos.length} 本回忆书，点击书脊后缓缓展开照片。</p>
          {isStressMode && (
            <p className="stress-note">
              当前为本地压力测试数据，不会读取或写入 Firebase。
            </p>
          )}
        </div>
        <div className="board-meta">
          <span>藏书</span>
          <strong>{photos.length}</strong>
        </div>
      </div>

      <div className="library-stacks" aria-label="回忆书架列表">
        {shelves.map((shelf, shelfIndex) => (
          <div className="memory-shelf" key={`shelf-${shelfIndex}`}>
            {shelf.map((photo, shelfPhotoIndex) => {
              const index = shelfIndex * BOOKS_PER_SHELF + shelfPhotoIndex;

              return (
                <motion.div
                  key={photo.id}
                  initial={{ opacity: 0, y: 24, rotate: -1 }}
                  animate={{ opacity: 1, y: 0, rotate: bookTilt(index) }}
                  transition={{ delay: Math.min(index, 18) * 0.025 }}
                  className="memory-book-wrap"
                  style={{ height: `${bookHeight(index)}px` }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(photo)}
                    className="memory-book"
                    style={{
                      '--book-color': bookColor(index),
                      '--book-accent': bookAccent(index),
                    } as CSSProperties}
                  >
                    <span
                      className="book-photo-grain"
                      style={{ backgroundImage: `url(${photo.url})` }}
                    />
                    <span className="book-cap top" />
                    <span className="book-title">{photo.title || '未命名'}</span>
                    <span className="book-year">{formatYear(photo)}</span>
                    <span className="book-index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="book-meta">
                      <BookOpen size={13} />
                      展开
                    </span>
                    <div className="sr-book-facts">
                      <span>
                        <CalendarDays size={14} />
                        {formatDate(photo)}
                      </span>
                      {photo.location && (
                        <span>
                          <MapPin size={14} />
                          {photo.location}
                        </span>
                      )}
                    </div>
                    <span className="book-cap bottom" />
                  </button>
                </motion.div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

function PreviewShelf() {
  return (
    <div className="preview-shelf" aria-hidden="true">
      {[218, 176, 248, 204, 232].map((height, index) => (
        <span
          key={height}
          className="preview-book"
          style={{
            height,
            '--book-color': bookColor(index),
            '--book-accent': bookAccent(index),
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

function chunkPhotos<T>(items: T[], size: number) {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function getStressPhotos() {
  if (!import.meta.env.DEV) {
    return null;
  }

  const requestedCount = Number(new URLSearchParams(window.location.search).get('stressBooks'));
  if (!Number.isFinite(requestedCount) || requestedCount <= 0) {
    return null;
  }

  const count = Math.min(Math.floor(requestedCount), MAX_STRESS_BOOKS);
  const titles = ['清晨路口', '欢迎牌前', '路上的一餐', '午后街景', '晚风之后', '抵达之前', '校门旁边', '车窗光影'];

  return Array.from({ length: count }, (_, index): Photo => {
    const photoIndex = (index % 16) + 1;
    return {
      id: `stress-photo-${index + 1}`,
      url: `/assets/prototype-photos/photo-${String(photoIndex).padStart(2, '0')}.jpg`,
      title: `${titles[index % titles.length]} ${String(index + 1).padStart(3, '0')}`,
      description: '开发态压力测试照片，用来验证大量回忆书时的书架密度和展开效果。',
      time: `2023-${String((index % 12) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`,
      location: index % 3 === 0 ? '上学路上' : '回忆书架',
      createdAt: Date.now() - index * 86400000,
      uploadedBy: 'stress-user',
      uploadedByName: '压力测试',
      uploadedByAvatar: '',
    };
  });
}

function formatYear(photo: Photo) {
  if (photo.time) {
    return photo.time.split('-')[0] || photo.time;
  }

  if (photo.createdAt) {
    return String(new Date(photo.createdAt).getFullYear());
  }

  return '----';
}

function bookHeight(index: number) {
  const heights = [236, 284, 218, 262, 248, 306, 230, 272];
  return heights[index % heights.length];
}

function bookTilt(index: number) {
  const tilts = [-1.5, 0.5, -0.5, 1.2, 0, -1, 0.8];
  return tilts[index % tilts.length];
}

function bookColor(index: number) {
  const colors = ['#4c3126', '#1f3f46', '#6d5743', '#7b3f2f', '#2e4635', '#51405a', '#8a623a', '#263248'];
  return colors[index % colors.length];
}

function bookAccent(index: number) {
  const accents = ['#d8b475', '#b8d5d1', '#dbc7a2', '#e0a083', '#bdd1a8', '#ccb8d8', '#e3c17c', '#bcc8dd'];
  return accents[index % accents.length];
}

function formatDate(photo: Photo) {
  if (photo.time) {
    return photo.time;
  }

  if (photo.createdAt) {
    return new Date(photo.createdAt).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }

  return '未标注日期';
}
