'use client';
import { useState, useEffect } from 'react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../lib/firebase';
import { AttachmentFile, parseUrlInput, formatUrlInput } from '../../types';
import styles from './admin.module.css';

const CATEGORIES = ['수업', '학급운영', '업무', '기타'];

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<'register' | 'manage'>('register');
  const [apps, setApps] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    id: '',
    title: '',
    category: CATEGORIES[0],
    urlsText: '',
    description: '',
    prompts: '',
    attachments: [] as AttachmentFile[]
  });
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');

  const parsedUrls = parseUrlInput(formData.urlsText);

  const fetchApps = async () => {
    try {
      const res = await fetch('/api/apps');
      const data = await res.json();
      setApps(data);
    } catch (error) {
      console.error('Failed to fetch apps', error);
    }
  };

  useEffect(() => {
    if (isAuthenticated && activeTab === 'manage') {
      fetchApps();
    }
  }, [isAuthenticated, activeTab]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: adminCode })
      });
      if (res.ok) {
        setIsAuthenticated(true);
      } else {
        setAuthError('관리자 코드가 올바르지 않습니다.');
      }
    } catch (error) {
      setAuthError('인증 중 오류가 발생했습니다.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadError('');

    const uploaded: AttachmentFile[] = [];

    try {
      for (const file of Array.from(files)) {
        let downloadURL = '';
        const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')) : '';
        const safeExt = ext.replace(/[^a-zA-Z0-9.]/g, '');
        const storagePath = `attachments/${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`;

        try {
          const storageRef = ref(storage, storagePath);
          await uploadBytes(storageRef, file, {
            contentType: file.type || 'application/octet-stream'
          });
          downloadURL = await getDownloadURL(storageRef);
        } catch {
          // 직접 업로드 실패 시 서버 API 업로드로 폴백
          const uploadForm = new FormData();
          uploadForm.append('file', file);
          const res = await fetch('/api/upload', {
            method: 'POST',
            body: uploadForm
          });
          if (!res.ok) {
            throw new Error(`'${file.name}' 업로드에 실패했습니다. Firebase Storage 설정을 확인해주세요.`);
          }
          const data = await res.json();
          downloadURL = data.url;
        }

        uploaded.push({
          name: file.name,
          url: downloadURL,
          type: file.type || '',
          size: file.size
        });
      }

      setFormData(prev => ({
        ...prev,
        attachments: [...prev.attachments, ...uploaded]
      }));
    } catch (error: any) {
      setUploadError(error.message || '파일 업로드 중 오류가 발생했습니다.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveAttachment = (index: number) => {
    setFormData(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedUrls.url) {
      setSubmitMessage('첫 번째 줄에 실행할 앱 주소를 입력해주세요.');
      return;
    }

    setIsSubmitting(true);
    setSubmitMessage('');

    try {
      const appData = {
        title: formData.title,
        category: formData.category,
        url: parsedUrls.url,
        blogUrl: parsedUrls.blogUrl,
        dashboardUrl: parsedUrls.dashboardUrl,
        description: formData.description,
        prompts: formData.prompts,
        attachments: formData.attachments,
        thumbnailUrl: ''
      };

      let res;
      if (formData.id) {
        res = await fetch(`/api/apps/${formData.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(appData)
        });
      } else {
        res = await fetch('/api/apps', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(appData)
        });
      }

      if (res.ok) {
        setSubmitMessage(formData.id ? '앱이 성공적으로 수정되었습니다!' : '앱이 성공적으로 등록되었습니다!');
        setFormData({ id: '', title: '', category: CATEGORIES[0], urlsText: '', description: '', prompts: '', attachments: [] });
        setUploadError('');
      } else {
        throw new Error('데이터 저장 실패');
      }
    } catch (error: any) {
      setSubmitMessage(error.message || '오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (app: any) => {
    setFormData({
      id: app.id,
      title: app.title,
      category: app.category || CATEGORIES[0],
      urlsText: formatUrlInput(app),
      description: app.description || '',
      prompts: app.prompts || '',
      attachments: Array.isArray(app.attachments) ? app.attachments : []
    });
    setActiveTab('register');
    setSubmitMessage('');
    setUploadError('');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/apps/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchApps();
      } else {
        alert('삭제에 실패했습니다.');
      }
    } catch (error) {
      console.error(error);
      alert('오류가 발생했습니다.');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className={styles.container}>
        <div className={`glass ${styles.authBox}`}>
          <h2>관리자 인증</h2>
          <form onSubmit={handleAuth} className={styles.form}>
            <input
              type="password"
              placeholder="관리자 코드를 입력하세요"
              className={styles.input}
              value={adminCode}
              onChange={e => setAdminCode(e.target.value)}
              required
            />
            {authError && <p className={styles.error}>{authError}</p>}
            <button type="submit" className="btn-primary">인증하기</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={`glass ${styles.adminBox}`}>
        <div className={styles.tabs}>
          <button
            className={`${styles.tabBtn} ${activeTab === 'register' ? styles.active : ''}`}
            onClick={() => {
              setActiveTab('register');
              setFormData({ id: '', title: '', category: CATEGORIES[0], urlsText: '', description: '', prompts: '', attachments: [] });
              setSubmitMessage('');
              setUploadError('');
            }}
          >
            앱 등록하기
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'manage' ? styles.active : ''}`}
            onClick={() => setActiveTab('manage')}
          >
            앱 관리하기
          </button>
        </div>

        {activeTab === 'register' ? (
          <>
            <h2>{formData.id ? '앱 수정하기' : '새로운 앱 등록'}</h2>
            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.field}>
                <label>앱 제목 *</label>
                <input
                  type="text"
                  className={styles.input}
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div className={styles.field}>
                <label>카테고리 *</label>
                <select
                  className={styles.input}
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                >
                  {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>

              <div className={styles.field}>
                <label>웹 주소 (앱 / 블로그 / 대시보드 한 칸에 입력) *</label>
                <span className={styles.helperText}>
                  엔터(줄바꿈)로 구분해 순서대로 적어주세요. (1줄: 앱 주소, 2줄: 블로그 주소, 3줄: 대시보드 주소)
                </span>
                <textarea
                  className={styles.input}
                  rows={3}
                  placeholder={`https://앱-주소.vercel.app\nhttps://블로그-주소.com (선택)\nhttps://대시보드-주소.com (선택)`}
                  value={formData.urlsText}
                  onChange={e => setFormData({ ...formData, urlsText: e.target.value })}
                  required
                />
                {formData.urlsText.trim() && (
                  <div className={styles.urlPreviewBox}>
                    <div className={styles.urlPreviewItem}>
                      <span className={styles.urlTagApp}>앱 주소</span>
                      <span className={styles.urlValue}>{parsedUrls.url || '미입력'}</span>
                    </div>
                    {parsedUrls.blogUrl && (
                      <div className={styles.urlPreviewItem}>
                        <span className={styles.urlTagBlog}>블로그</span>
                        <span className={styles.urlValue}>{parsedUrls.blogUrl}</span>
                      </div>
                    )}
                    {parsedUrls.dashboardUrl && (
                      <div className={styles.urlPreviewItem}>
                        <span className={styles.urlTagDash}>대시보드</span>
                        <span className={styles.urlValue}>{parsedUrls.dashboardUrl}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className={styles.field}>
                <label>짧은 설명</label>
                <textarea
                  className={styles.input}
                  rows={3}
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className={styles.field}>
                <label>첨부파일 (한글 / PDF 등 자료)</label>
                <span className={styles.helperText}>
                  한글(.hwp, .hwpx), PDF(.pdf), 문서 파일 등을 여러 개 첨부할 수 있어요.
                </span>
                <div className={styles.uploadBox}>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.hwp,.hwpx,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip"
                    onChange={handleFileUpload}
                    disabled={isUploading}
                    className={styles.fileInput}
                  />
                  {isUploading && <span className={styles.uploadingText}>파일 업로드 중...</span>}
                </div>
                {uploadError && <p className={styles.error}>{uploadError}</p>}
                {formData.attachments.length > 0 && (
                  <div className={styles.attachmentList}>
                    {formData.attachments.map((file, idx) => (
                      <div key={`${file.url}-${idx}`} className={styles.attachmentItem}>
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.attachmentName}
                        >
                          📎 {file.name}
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(idx)}
                          className={styles.removeFileBtn}
                        >
                          삭제
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={styles.field}>
                <label>AI 프롬프트</label>
                <textarea
                  className={styles.input}
                  rows={5}
                  value={formData.prompts}
                  onChange={e => setFormData({ ...formData, prompts: e.target.value })}
                  placeholder="앱 개발에 사용된 AI 프롬프트를 입력하세요"
                />
              </div>

              {submitMessage && (
                <p className={submitMessage.includes('성공') ? styles.success : styles.error}>
                  {submitMessage}
                </p>
              )}

              <button type="submit" className={`btn-primary ${styles.submitBtn}`} disabled={isSubmitting || isUploading}>
                {isSubmitting ? '처리 중...' : isUploading ? '파일 업로드 중...' : (formData.id ? '앱 수정 완료' : '앱 등록하기')}
              </button>
            </form>
          </>
        ) : (
          <>
            <h2>등록된 앱 관리</h2>
            <div className={styles.appList}>
              {apps.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>등록된 앱이 없습니다.</p>
              ) : (
                apps.map(app => (
                  <div key={app.id} className={styles.appItem}>
                    <div className={styles.appInfo}>
                      <h3>{app.title}</h3>
                      <p>[{app.category}] 앱: {app.url}</p>
                      {app.blogUrl && <p>블로그: {app.blogUrl}</p>}
                      {app.dashboardUrl && <p>대시보드: {app.dashboardUrl}</p>}
                      {app.attachments && app.attachments.length > 0 && (
                        <p>📎 첨부파일: {app.attachments.map((f: AttachmentFile) => f.name).join(', ')}</p>
                      )}
                    </div>
                    <div className={styles.appActions}>
                      <button className={styles.editBtn} onClick={() => handleEdit(app)}>수정</button>
                      <button className={styles.deleteBtn} onClick={() => handleDelete(app.id)}>삭제</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
