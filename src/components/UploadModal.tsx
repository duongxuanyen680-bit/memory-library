import { type ChangeEvent, type DragEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable, type UploadTaskSnapshot } from 'firebase/storage';
import { db, storage } from '../firebase';
import { LocalUser } from '../types';
import { X, Upload, MapPin, Calendar, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: LocalUser;
}

const MAX_IMAGE_SIDE = 1600;
const JPEG_QUALITY = 0.82;
const ONE_MB = 1024 * 1024;

function formatFileSize(size: number) {
  if (size < ONE_MB) {
    return `${Math.round(size / 1024)} KB`;
  }

  return `${(size / ONE_MB).toFixed(1)} MB`;
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('图片读取失败'));
    };
    image.src = objectUrl;
  });
}

async function compressImage(file: File) {
  if (file.type === 'image/gif' || file.size < ONE_MB) {
    return file;
  }

  const image = await loadImage(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.round(image.naturalWidth * scale);
  const height = Math.round(image.naturalHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) {
    return file;
  }

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
  });

  if (!blob || blob.size >= file.size) {
    return file;
  }

  return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}

export default function UploadModal({ isOpen, onClose, user }: UploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const selectFile = (file?: File) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('请选择 JPG、PNG、WebP 或 GIF 等图片文件');
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
    setUploadProgress(0);
    setUploadStatus('');

    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    selectFile(e.target.files?.[0]);
  };

  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    selectFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('请先选择一张图片');
      return;
    }
    
    setLoading(true);
    setUploadProgress(0);
    setUploadStatus('正在压缩图片...');
    try {
      const uploadFile = await compressImage(selectedFile);
      const safeName = uploadFile.name.replace(/[^\w.-]/g, '_');
      const imageRef = ref(storage, `photos/${user.uid}/${Date.now()}-${safeName}`);
      const uploadTask = uploadBytesResumable(imageRef, uploadFile, {
        contentType: uploadFile.type,
        customMetadata: {
          originalName: selectedFile.name,
          originalSize: String(selectedFile.size),
          uploadedSize: String(uploadFile.size),
        },
      });

      setUploadStatus(
        uploadFile.size < selectedFile.size
          ? `已压缩：${formatFileSize(selectedFile.size)} → ${formatFileSize(uploadFile.size)}`
          : `准备上传：${formatFileSize(uploadFile.size)}`
      );

      const snapshot = await new Promise<UploadTaskSnapshot>((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
            setUploadProgress(progress);
            setUploadStatus(`正在上传：${progress}%`);
          },
          reject,
          () => resolve(uploadTask.snapshot)
        );
      });
      const url = await getDownloadURL(snapshot.ref);

      await addDoc(collection(db, 'photos'), {
        url,
        title,
        description,
        time,
        location,
        createdAt: Date.now(),
        uploadedBy: user.uid,
        uploadedByName: user.displayName,
        uploadedByAvatar: user.photoURL || ''
      });
      onClose();
    } catch (error) {
      console.error('照片上传失败：', error);
      setError('上传失败，请换一张较小的图片或稍后再试');
    } finally {
      setLoading(false);
      setUploadStatus('');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="modal-layer">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="modal-backdrop"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="upload-panel"
          >
            <div className="modal-titlebar">
              <div>
                <span className="eyebrow">装订回忆</span>
                <h2>装订新照片</h2>
              </div>
              <button onClick={onClose} className="icon-button" title="关闭">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="upload-form">
              <section className="upload-preview-column">
                <label className="field-label with-icon">
                  <ImageIcon size={14} className="mr-2" />
                  图片文件
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`upload-dropzone ${dragActive ? 'is-dragging' : ''}`}
                >
                  {previewUrl ? (
                    <div className="upload-book-preview">
                      <div className="upload-book-cover">
                        <span>{title || '未命名'}</span>
                        <small>{time ? time.split('-')[0] : '回忆书'}</small>
                      </div>
                      <div className="upload-photo-page">
                        <img src={previewUrl} alt="已选择的图片预览" />
                      </div>
                    </div>
                  ) : (
                    <div className="dropzone-copy">
                      <Upload size={28} />
                      <p>拖动 JPG、PNG 等图片到这里</p>
                      <span>也可以点击选择本地图片，随后装订成书</span>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {selectedFile && (
                  <p className="file-note">
                    已选择：{selectedFile.name}（{formatFileSize(selectedFile.size)}）
                  </p>
                )}
              </section>
              
              <section className="upload-fields">
              <div>
                <label className="field-label">标题</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例如：到达学校的早晨"
                  className="text-field"
                />
              </div>

              <div className="two-column-fields">
                <div>
                  <label className="field-label with-icon">
                    <Calendar size={14} />
                    日期
                  </label>
                  <input
                    type="date"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="text-field"
                  />
                </div>
                <div>
                  <label className="field-label with-icon">
                    <MapPin size={14} />
                    地点
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="例如：校门口"
                    className="text-field"
                  />
                </div>
              </div>

              <div>
                <label className="field-label">描述和故事</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="写下这段回忆背后的故事..."
                  rows={4}
                  className="text-field story-field"
                />
              </div>

              {error && <p className="form-error">{error}</p>}
              {loading && (
                <div className="upload-progress">
                  <div>
                    <div
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p>{uploadStatus || '正在处理图片...'}</p>
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={onClose}
                  className="secondary-button"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={loading || !selectedFile}
                  className="primary-button"
                >
                  {loading ? (
                    <span className="button-spinner" />
                  ) : (
                    <Upload size={16} />
                  )}
                  {loading ? '上传中...' : '装订成书'}
                </button>
              </div>
              </section>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
