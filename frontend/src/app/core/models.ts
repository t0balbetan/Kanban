export interface User {
  id: number;
  name: string;
  email: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface Board {
  id: number;
  name: string;
}

export interface Column {
  id: number;
  name: string;
  position: number;
}

export interface Card {
  id: number;
  title: string;
  description: string | null;
  position: number;
  dueDate: string | null;
  columnId: number;
}

export interface KanbanColumn extends Column {
  cards: Card[];
}

export interface CardPayload {
  title: string;
  description: string | null;
  dueDate: string | null;
}