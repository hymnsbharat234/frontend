export type MessageRole = "user" | "assistant";

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
}

export interface Conversation {
  conversation_id: string;
  title: string;
  user_id?: string | null;
  created_at: string;
  updated_at: string;
}
