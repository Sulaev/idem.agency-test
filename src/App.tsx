import { MentionTextarea } from './components/MentionTextarea';
import { MOCK_USERS } from './data/users';
import './App.css';

function App() {
  return (
    <div className="app">
      <div className="card">
        <h1>Тестовое задание — idem.agency</h1>
        <p className="subtitle">
          Введите текст и начните с <kbd>@</kbd> для упоминания пользователей
        </p>
        <MentionTextarea users={MOCK_USERS} />
      </div>
    </div>
  );
}

export default App;
