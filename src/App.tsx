import React, { useState, useEffect, useMemo } from 'react';
import './App.css';

const API_KEY = '1c7e071a-236f-419f-bcf4-282f3276f8f5';

const POKEBALLS = [
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/great-ball.png',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/safari-ball.png',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/ultra-ball.png',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/master-ball.png',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/luxury-ball.png',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/premier-ball.png',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dusk-ball.png',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/quick-ball.png',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/cherish-ball.png',
];

const TYPES = [
  { name: 'Fire', color: '#ff4422' },
  { name: 'Water', color: '#3399ff' },
  { name: 'Grass', color: '#77cc55' },
  { name: 'Electric', color: '#ffcc33' },
  { name: 'Psychic', color: '#ff5599' },
  { name: 'Fighting', color: '#bb5544' },
  { name: 'Darkness', color: '#777788' },
  { name: 'Metal', color: '#aaaabb' },
  { name: 'Dragon', color: '#7766ee' },
  { name: 'Colorless', color: '#999999' },
];

export default function App() {
  const [sets, setSets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSet, setSelectedSet] = useState(null);
  const [selectedSetName, setSelectedSetName] = useState('');
  const [cards, setCards] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedCard, setSelectedCard] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [sortBy, setSortBy] = useState('number');
  const [favorites, setFavorites] = useState(() =>
    JSON.parse(localStorage.getItem('pokeFavs') || '[]')
  );
  const [showFavs, setShowFavs] = useState(false);

  const [initialLoading, setInitialLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ballIndex, setBallIndex] = useState(0);

  useEffect(() => {
    localStorage.setItem('pokeFavs', JSON.stringify(favorites));
  }, [favorites]);

  // Ciclo de Pokéballs durante la carga
  useEffect(() => {
    if (initialLoading || moreLoading) {
      const interval = setInterval(
        () => setBallIndex((prev) => (prev + 1) % POKEBALLS.length),
        1500 // Un poco más rápido para que se vea dinámico
      );
      return () => clearInterval(interval);
    }
  }, [initialLoading, moreLoading]);

  useEffect(() => {
    fetchData('https://api.pokemontcg.io/v2/sets?orderBy=-releaseDate');
  }, []);

  const fetchData = async (url, isMore = false) => {
    if (isMore) setMoreLoading(true);
    else {
      setInitialLoading(true);
      setProgress(10);
    }
    try {
      const response = await fetch(url, { headers: { 'X-Api-Key': API_KEY } });
      if (!isMore) setProgress(70);
      const data = await response.json();
      if (isMore) setCards((prev) => [...prev, ...data.data]);
      else {
        if (url.includes('sets')) setSets(data.data);
        else setCards(data.data);
      }
      setHasMore(data.data.length === 25);
      if (!isMore) setProgress(100);
      setTimeout(() => {
        setInitialLoading(false);
        setMoreLoading(false);
      }, 600);
    } catch (error) {
      setInitialLoading(false);
      setMoreLoading(false);
    }
  };

  const loadSetCards = (setObj, pageNum = 1, query = '', type = '') => {
    const isMore = pageNum > 1;
    if (!isMore) {
      setSelectedSet(setObj.id);
      setSelectedSetName(setObj.name);
      setCards([]);
      setShowFavs(false);
    }
    setPage(pageNum);
    let q = `set.id:${setObj.id}`;
    if (query) q += ` name:"*${query}*"`;
    if (type) q += ` types:${type}`;
    fetchData(
      `https://api.pokemontcg.io/v2/cards?q=${q}&pageSize=25&page=${pageNum}`,
      isMore
    );
  };

  const handleSearch = (val) => {
    setSearchTerm(val);
    if (selectedSet) {
      loadSetCards(
        { id: selectedSet, name: selectedSetName },
        1,
        val,
        typeFilter
      );
    }
  };

  const toggleFav = (card, e) => {
    e.stopPropagation();
    setFavorites((prev) =>
      prev.find((f) => f.id === card.id)
        ? prev.filter((f) => f.id !== card.id)
        : [...prev, card]
    );
  };

  const filteredSets = useMemo(() => {
    if (selectedSet || showFavs) return [];
    return sets.filter((s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [sets, searchTerm, selectedSet, showFavs]);

  const sortedCards = useMemo(() => {
    let result = [...cards];
    if (showFavs) {
      result = favorites.filter((f) =>
        f.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    result.sort((a, b) => {
      const priceA = a.cardmarket?.prices?.averageSellPrice || 0;
      const priceB = b.cardmarket?.prices?.averageSellPrice || 0;
      switch (sortBy) {
        case 'price-asc':
          return priceA - priceB;
        case 'price-desc':
          return priceB - priceA;
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'number':
          return (parseInt(a.number) || 0) - (parseInt(b.number) || 0);
        default:
          return 0;
      }
    });
    return result;
  }, [cards, favorites, showFavs, sortBy, searchTerm]);

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-main">
          <div className="header-side left">
            {selectedSet || showFavs ? (
              <button
                className="back-btn"
                onClick={() => {
                  setSelectedSet(null);
                  setSelectedSetName('');
                  setShowFavs(false);
                  setTypeFilter('');
                  setSearchTerm('');
                }}
              >
                ← Volver
              </button>
            ) : (
              <button
                className="fav-toggle-btn"
                onClick={() => setShowFavs(true)}
              >
                ⭐ Favoritos ({favorites.length})
              </button>
            )}
          </div>
          <div className="title-area">
            <h1 className="title">PokeCards</h1>
            {(selectedSetName || showFavs) && (
              <h2 className="subtitle-set">
                {showFavs ? 'Mis Favoritos' : selectedSetName}
              </h2>
            )}
          </div>
          <div className="header-side right">
            {(selectedSet || showFavs) && (
              <select
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="number">№ Número</option>
                <option value="price-asc">€ Menor Precio</option>
                <option value="price-desc">€ Mayor Precio</option>
                <option value="name-asc">A-Z Nombre</option>
                <option value="name-desc">Z-A Nombre</option>
              </select>
            )}
            <input
              type="text"
              placeholder={
                selectedSet ? 'Buscar Pokémon...' : 'Buscar expansión...'
              }
              className="search-input"
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
        </div>
        {selectedSet && !showFavs && (
          <div className="filter-bar">
            {TYPES.map((t) => (
              <button
                key={t.name}
                className={`type-btn ${typeFilter === t.name ? 'active' : ''}`}
                style={{
                  '--type-color': t.color,
                  color: typeFilter === t.name ? 'white' : t.color,
                }}
                onClick={() => {
                  const next = typeFilter === t.name ? '' : t.name;
                  setTypeFilter(next);
                  loadSetCards(
                    { id: selectedSet, name: selectedSetName },
                    1,
                    searchTerm,
                    next
                  );
                }}
              >
                {t.name}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="content">
        {initialLoading ? (
          <div className="loader-container">
            {/* AQUÍ ESTÁN LOS TEXTOS AMARILLOS */}
            <div className="loader">
              {selectedSet ? 'Cargando cartas...' : 'Cargando expansiones...'}
            </div>
            <div className="ball-wrap">
              <img
                key={ballIndex}
                src={POKEBALLS[ballIndex]}
                className="ball-anim"
                alt=""
              />
            </div>
            <div className="progress-bar-container">
              <div
                className="progress-bar-fill"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="loading-percentage">{progress}%</div>
          </div>
        ) : (
          <div className="grid">
            {!selectedSet && !showFavs
              ? filteredSets.map((set) => (
                  <div
                    key={set.id}
                    className="card set-card"
                    onClick={() => loadSetCards(set)}
                  >
                    <div className="set-img-container">
                      <img
                        src={set.images.logo}
                        alt={set.name}
                        className="set-logo-img"
                      />
                    </div>
                    <h3 className="card-name">{set.name}</h3>
                    <p className="release-date">{set.releaseDate}</p>
                  </div>
                ))
              : sortedCards.map((card) => {
                  const isFavorite = favorites.find((f) => f.id === card.id);
                  return (
                    <div
                      key={card.id}
                      className="card pokemon-card"
                      onClick={() => setSelectedCard(card)}
                    >
                      <button
                        className={`fav-star-btn ${isFavorite ? 'active' : ''}`}
                        onClick={(e) => toggleFav(card, e)}
                      >
                        <svg viewBox="0 0 24 24" className="star-svg">
                          <path d="M12 1.7L15.1 8.2L22.2 9.3L17.1 14.3L18.3 21.4L12 18L5.7 21.4L6.9 14.3L1.8 9.3L8.9 8.2L12 1.7Z" />
                        </svg>
                      </button>
                      <div className="card-img-wrapper">
                        <img
                          src={card.images.small}
                          alt={card.name}
                          className="card-photo"
                        />
                      </div>
                      <h3 className="card-name">{card.name}</h3>
                      <p className="price-text">
                        €{card.cardmarket?.prices?.averageSellPrice || '?.??'}
                      </p>
                    </div>
                  );
                })}
          </div>
        )}
        {selectedSet && hasMore && !moreLoading && !showFavs && (
          <div className="load-more-container">
            <button
              className="load-more-btn"
              onClick={() =>
                loadSetCards(
                  { id: selectedSet, name: selectedSetName },
                  page + 1,
                  searchTerm,
                  typeFilter
                )
              }
            >
              Cargar más
            </button>
          </div>
        )}
      </main>

      {selectedCard && (
        <div className="modal-overlay" onClick={() => setSelectedCard(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-x" onClick={() => setSelectedCard(null)}>
              ×
            </button>
            <div className="modal-flex-row">
              <img
                src={selectedCard.images.large}
                alt={selectedCard.name}
                className="img-large"
              />
              <div className="modal-info-panel">
                <h2 className="modal-title">
                  {selectedCard.name}{' '}
                  <span className="hp-text">
                    {selectedCard.hp ? `HP ${selectedCard.hp}` : ''}
                  </span>
                </h2>
                <div className="modal-details">
                  <p>
                    <strong>Ilustrador:</strong> {selectedCard.artist || 'N/A'}
                  </p>
                  <p>
                    <strong>Tipo:</strong>{' '}
                    {selectedCard.types?.join(', ') || 'N/A'}
                  </p>
                  <p>
                    <strong>Rareza:</strong> {selectedCard.rarity || 'Común'}
                  </p>
                  <p>
                    <strong>Colección:</strong> {selectedCard.set.name} (
                    {selectedCard.number}/{selectedCard.set.printedTotal})
                  </p>
                </div>
                <p className="price-text big-price">
                  €{selectedCard.cardmarket?.prices?.averageSellPrice || '0.00'}
                </p>
                <div className="modal-links">
                  <a
                    href={selectedCard.cardmarket?.url}
                    target="_blank"
                    rel="noreferrer"
                    className="link-btn cm"
                  >
                    Ver en Cardmarket
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
