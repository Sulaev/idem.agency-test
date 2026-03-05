export interface User {
  id: string;
  username: string;
  fullName: string;
}

export const MOCK_USERS: User[] = [
  { id: '1', username: 'ivanov', fullName: 'Иванов Иван Иванович' },
  { id: '2', username: 'petrov', fullName: 'Петров Пётр Петрович' },
  { id: '3', username: 'sidorova', fullName: 'Сидорова Анна Сергеевна' },
  { id: '4', username: 'kozlov', fullName: 'Козлов Алексей Дмитриевич' },
  { id: '5', username: 'nikolaeva', fullName: 'Николаева Мария Александровна' },
  { id: '6', username: 'smirnov', fullName: 'Смирнов Дмитрий Олегович' },
  { id: '7', username: 'volkov', fullName: 'Волков Сергей Николаевич' },
  { id: '8', username: 'alexeev', fullName: 'Алексеев Андрей Владимирович' },
  { id: '9', username: 'admin', fullName: 'Администратор Системы' },
  { id: '10', username: 'manager', fullName: 'Менеджер Проектов' },
];
