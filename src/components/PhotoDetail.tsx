import { type FormEvent, useEffect, useState } from 'react';
import { addDoc, collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { Comment, LocalUser, Photo } from '../types';
import { Calendar, MapPin, Send, User as UserIcon, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface PhotoDetailProps {
  photo: Photo;
  onClose: () => void;
  user: LocalUser;
}

function Avatar({ src, name, size = 'w-6 h-6' }: { src?: string; name: string; size?: string }) {
  if (src) {
    return <img src={src} alt={name} className={`${size} rounded-full flex-shrink-0 border border-white shadow-sm`} />;
  }

  return (
    <div className={`${size} rounded-full flex-shrink-0 border border-white shadow-sm bg-[#2c1810] text-white flex items-center justify-center text-[10px] font-bold`}>
      {name.slice(0, 1)}
    </div>
  );
}

export default function PhotoDetail({ photo, onClose, user }: PhotoDetailProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'comments'), 
      where('photoId', '==', photo.id),
      orderBy('createdAt', 'asc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const commentData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Comment[];
      setComments(commentData);
    });

    return () => unsubscribe();
  }, [photo.id]);

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'comments'), {
        photoId: photo.id,
        text: newComment,
        authorId: user.uid,
        authorName: user.displayName,
        authorAvatar: user.photoURL || '',
        createdAt: Date.now()
      });
      setNewComment('');
    } catch (error) {
      console.error('Error adding comment: ', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-layer detail-layer">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="modal-backdrop is-darker"
      />
      
      <div className="detail-panel">
        
        <motion.div
          initial={{ opacity: 0, scale: 0.94, x: -20 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="detail-photo-stage"
        >
          <button 
            onClick={onClose}
            className="detail-close icon-button"
            title="关闭"
          >
            <X size={20} />
          </button>
          
          <div className="unfold-book" aria-label="展开的回忆书">
            <motion.div
              className="book-cover-left"
              initial={{ rotateY: 0 }}
              animate={{ rotateY: -176 }}
              transition={{ duration: 1.18, ease: [0.2, 0.78, 0.22, 1] }}
            >
              <span className="cover-title">{photo.title || '未命名'}</span>
              <span className="cover-year">
                {photo.time?.split('-')[0] || new Date(photo.createdAt).getFullYear()}
              </span>
            </motion.div>

            <div className="book-page left-page">
              <span>我们的回忆</span>
              <strong>{photo.title || '未命名'}</strong>
              <p>{photo.location || '未标注地点'}</p>
            </div>

            <motion.div
              className="book-page photo-page"
              initial={{ opacity: 0, filter: 'blur(10px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              transition={{ duration: 0.7, delay: 0.42 }}
            >
              <div className="photo-backdrop" style={{ backgroundImage: `url(${photo.url})` }} />
              <img src={photo.url} alt={photo.title} />
            </motion.div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.3, ease: "easeOut" }}
          className="detail-sidebar"
        >
          <div className="detail-scroll custom-scrollbar">
            <div className="detail-heading">
              <div className="detail-date">
                <Calendar size={14} />
                {photo.time || formatDistanceToNow(photo.createdAt, { addSuffix: true, locale: zhCN })}
              </div>
              <h3>{photo.title}</h3>
              
              {photo.description && (
                <p>
                  {photo.description}
                </p>
              )}
            </div>

            <div className="detail-facts">
              {photo.location && (
                <div>
                  <MapPin size={14} />
                  {photo.location}
                </div>
              )}
              <div>
                <Avatar src={photo.uploadedByAvatar} name={photo.uploadedByName} size="mini-avatar" />
                <UserIcon size={14} />
                由 {photo.uploadedByName} 上传
              </div>
            </div>

            <div className="comments-section">
              <h4>留言</h4>
              
              <div className="comment-list">
                {comments.length === 0 ? (
                  <p className="empty-comment">还没有留言。</p>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="comment-row">
                      <Avatar src={comment.authorAvatar} name={comment.authorName} />
                      <div>
                        <div className="comment-meta">
                          <span>{comment.authorName}</span>
                          <time>
                            {formatDistanceToNow(comment.createdAt, { addSuffix: true, locale: zhCN })}
                          </time>
                        </div>
                        <p>{comment.text}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="comment-composer">
            <form onSubmit={handleAddComment}>
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="写下你的想法..."
              />
              <button
                type="submit"
                disabled={!newComment.trim() || loading}
                className="icon-button"
                title="发送留言"
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
