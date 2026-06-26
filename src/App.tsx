import { type FormEvent, useEffect, useState } from 'react';
import Bookshelf from './components/Bookshelf';
import UploadModal from './components/UploadModal';
import PhotoDetail from './components/PhotoDetail';
import { LocalUser, Photo } from './types';
import { ImagePlus, LogOut, Sparkles } from 'lucide-react';

const ACCOUNTS: Record<string, string> = {
  '徐浩翔': '20050731',
  '许轩祎': '20050711',
};

const STORAGE_KEY = 'memory-library-user';

function createLocalUser(name: string): LocalUser {
  return {
    uid: name,
    displayName: name,
    photoURL: '',
  };
}

export default function App() {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    const savedName = window.localStorage.getItem(STORAGE_KEY);
    if (savedName && ACCOUNTS[savedName]) {
      setUser(createLocalUser(savedName));
    }
  }, []);

  const signIn = (e: FormEvent) => {
    e.preventDefault();
    const normalizedName = username.trim();

    if (ACCOUNTS[normalizedName] !== password) {
      setLoginError('账户名或密码不正确');
      return;
    }

    const localUser = createLocalUser(normalizedName);
    window.localStorage.setItem(STORAGE_KEY, normalizedName);
    setUser(localUser);
    setUsername('');
    setPassword('');
    setLoginError('');
  };

  const signOut = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setSelectedPhoto(null);
    setIsUploadModalOpen(false);
  };

  return (
    <div className="app-shell">
      <header className="gallery-header">
        <div className="brand-lockup">
          <span className="eyebrow">私密书架</span>
          <strong>我们的回忆</strong>
          <p>把一路上的片刻，装订成一本本可以展开的回忆书。</p>
        </div>

        <div className="header-actions">
          {user ? (
            <>
              <div className="user-chip" aria-label={`当前用户：${user.displayName}`}>
                <span className="avatar-token">{user.displayName.slice(0, 1)}</span>
                <span>{user.displayName}</span>
                <button onClick={signOut} className="icon-button" title="退出登录">
                  <LogOut size={18} />
                </button>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="primary-button"
              >
                <ImagePlus size={18} />
                <span>上传照片</span>
              </button>
            </>
          ) : (
            <span className="privacy-note">仅登录后可进入书架</span>
          )}
        </div>
      </header>

      <main className="app-main">
        {user ? (
          <Bookshelf onSelectPhoto={setSelectedPhoto} />
        ) : (
          <section className="login-stage">
            <div className="login-copy">
              <span className="eyebrow">回忆入口</span>
              <h1>欢迎来到我们的回忆书架</h1>
              <p>
                上传照片，补上时间、地点和故事。每张照片都会成为书架上的一本书，点击后再慢慢展开。
              </p>
              <div className="login-note">
                <Sparkles size={18} />
                <span>登录后可查看书架、上传新照片并留下留言。</span>
              </div>
            </div>

            <form onSubmit={signIn} className="login-card">
              <div>
                <label className="field-label">账户</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="输入账户名"
                  className="text-field"
                />
              </div>
              <div>
                <label className="field-label">密码</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="输入密码"
                  className="text-field"
                />
              </div>
              {loginError && <p className="form-error">{loginError}</p>}
              <button type="submit" className="primary-button full-width">
                进入书架
              </button>
            </form>
          </section>
        )}
      </main>

      {isUploadModalOpen && user && (
        <UploadModal
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          user={user}
        />
      )}

      {selectedPhoto && user && (
        <PhotoDetail
          photo={selectedPhoto}
          onClose={() => setSelectedPhoto(null)}
          user={user}
        />
      )}
    </div>
  );
}
