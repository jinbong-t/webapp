'use client';
import { useState, useEffect } from 'react';
import { AppData } from '../types';
import AppCard from '../components/AppCard';
import CategoryFilter from '../components/CategoryFilter';
import styles from './page.module.css';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['수업', '학급운영', '업무', '기타'];

export default function Home() {
  const [apps, setApps] = useState<AppData[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const { user, loading: authLoading, signInWithGoogle } = useAuth();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (authLoading || !user || loading) return;

    window.scrollTo(0, 0);

    let userScrolled = false;
    const markUserScrolled = () => {
      userScrolled = true;
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', 'Home', 'End'].includes(e.code)) {
        userScrolled = true;
      }
    };
    const handleScroll = () => {
      if (!userScrolled && window.scrollY > 0) {
        window.scrollTo(0, 0);
      }
    };

    window.addEventListener('wheel', markUserScrolled, { passive: true });
    window.addEventListener('touchmove', markUserScrolled, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll);

    const timer = window.setTimeout(() => {
      userScrolled = true;
    }, 5000);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('wheel', markUserScrolled);
      window.removeEventListener('touchmove', markUserScrolled);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [authLoading, user, loading]);

  useEffect(() => {
    fetch('/api/apps')
      .then(res => res.json())
      .then(data => {
        setApps(data);
        setLoading(false);
      });
  }, []);

  const filteredApps = apps.filter(app => {
    const matchCategory = selectedCategory === '전체' || app.category === selectedCategory;
    const matchSearch = app.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch && app.isActive;
  });

  return (
    <div className={styles.container}>
        <div className={styles.hero}>
        <h1 className={styles.title}>진영쌤이 만든 웹앱 모음</h1>
        <p className={styles.subtitle}>학교에서 필요한 여러 웹앱을 빠르게 찾고 바로 실행하세요.</p>
        {authLoading ? (
          <div className={styles.loading}>로그인 상태를 확인하는 중...</div>
        ) : !user ? (
          <div className={styles.loginPrompt}>
            <p>웹앱 모음을 이용하시려면 먼저 로그인이 필요합니다! 🔐</p>
            <button onClick={signInWithGoogle} className={styles.heroLoginBtn}>
              구글 계정으로 1초만에 시작하기
            </button>
          </div>
        ) : (
          <div className={styles.searchBox}>
            <input 
              type="text" 
              placeholder="앱 이름 또는 키워드를 검색하세요" 
              className={styles.searchInput}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        )}
      </div>

      {!authLoading && user && (
        <>
          <CategoryFilter 
            categories={CATEGORIES} 
            selected={selectedCategory} 
            onSelect={setSelectedCategory} 
          />

          {loading ? (
            <div className={styles.loading}>앱 목록을 불러오는 중...</div>
          ) : filteredApps.length > 0 ? (
            <div className={styles.grid}>
              {filteredApps.map(app => (
                <AppCard key={app.id} app={app} />
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <h2>검색 결과가 없습니다.</h2>
              <p>다른 키워드로 검색하거나 카테고리를 변경해보세요.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
