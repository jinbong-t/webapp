'use client';
import { useEffect, useRef, useState } from 'react';
import { AppData, parseUrlInput } from '../types';
import styles from './AppCard.module.css';

export default function AppCard({ app }: { app: AppData }) {
  const parsed = parseUrlInput(app.url);
  const appUrl = parsed.url || app.url;
  const blogUrl = app.blogUrl || parsed.blogUrl;
  const dashboardUrl = app.dashboardUrl || parsed.dashboardUrl;

  const cardRef = useRef<HTMLDivElement>(null);
  const [shouldLoadIframe, setShouldLoadIframe] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !appUrl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoadIframe(true);
          observer.disconnect();
        }
      },
      { rootMargin: '50px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [appUrl]);

  const handleMissingLink = (type: string) => {
    alert(`아직 등록된 ${type} 주소가 없습니다. 관리자 페이지에서 추가해주세요!`);
  };

  return (
    <div ref={cardRef} className={`glass glass-hover ${styles.card}`}>
      <a
        href={appUrl || '#'}
        target={appUrl ? '_blank' : undefined}
        rel={appUrl ? 'noopener noreferrer' : undefined}
        className={styles.imageWrapper}
        title={`${app.title} 바로 실행하기`}
      >
        {appUrl && shouldLoadIframe ? (
          <div className={styles.iframeContainer} inert={true}>
            <iframe
              src={appUrl}
              className={styles.iframe}
              loading="lazy"
              tabIndex={-1}
              aria-hidden="true"
              scrolling="no"
              inert={true}
              title={`${app.title} 미리보기`}
            />
          </div>
        ) : (
          <div className={styles.placeholder}>
            <span>{app.title.charAt(0)}</span>
          </div>
        )}
        <div className={styles.previewOverlay}>
          <span className={styles.previewOverlayText}>클릭하여 앱 실행 🚀</span>
        </div>
        <div className={styles.badge}>{app.category}</div>
      </a>
      <div className={styles.content}>
        <h3 className={styles.title}>{app.title}</h3>
        {app.description && <p className={styles.desc}>{app.description}</p>}
        <div className={styles.actions}>
          <a
            href={appUrl || '#'}
            target={appUrl ? '_blank' : undefined}
            rel={appUrl ? 'noopener noreferrer' : undefined}
            className={`btn-primary ${styles.actionBtn} ${styles.launchBtn}`}
          >
            앱 실행
          </a>

          {blogUrl ? (
            <a
              href={blogUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn-secondary ${styles.actionBtn} ${styles.blogBtn}`}
            >
              블로그
            </a>
          ) : (
            <button
              type="button"
              onClick={() => handleMissingLink('블로그')}
              className={`btn-secondary ${styles.actionBtn} ${styles.blogBtn} ${styles.inactiveBtn}`}
            >
              블로그
            </button>
          )}

          {dashboardUrl ? (
            <a
              href={dashboardUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn-secondary ${styles.actionBtn} ${styles.dashboardBtn}`}
            >
              대시보드
            </a>
          ) : (
            <button
              type="button"
              onClick={() => handleMissingLink('대시보드')}
              className={`btn-secondary ${styles.actionBtn} ${styles.dashboardBtn} ${styles.inactiveBtn}`}
            >
              대시보드
            </button>
          )}
        </div>

        {app.attachments && app.attachments.length > 0 && (
          <div className={styles.attachments}>
            {app.attachments.map((file, idx) => {
              const lower = file.name.toLowerCase();
              const isPdf = lower.endsWith('.pdf');
              const isHwp = lower.endsWith('.hwp') || lower.endsWith('.hwpx');
              const icon = isPdf ? '📕' : isHwp ? '📘' : '📎';
              const badgeClass = isPdf
                ? styles.filePdf
                : isHwp
                  ? styles.fileHwp
                  : styles.fileOther;

              return (
                <a
                  key={`${file.url}-${idx}`}
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={!isPdf ? file.name : undefined}
                  className={`${styles.fileChip} ${badgeClass}`}
                  title={`${file.name} (${isPdf ? '열기' : '다운로드'})`}
                >
                  <span className={styles.fileIcon}>{icon}</span>
                  <span className={styles.fileName}>{file.name}</span>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
