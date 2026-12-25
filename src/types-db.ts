export type ItemType = 'lost' | 'found';
export type ItemStatus = 'open' | 'pending' | 'approved' | 'returned';
export type MatchQuality = 'good' | 'unsure' | 'none';
export type ClaimStatus = 'pending' | 'approved' | 'rejected';

export interface DbItem {
  id: string;
  reporter_id: string;
  type: ItemType;
  name: string;
  location: string;
  date: string;
  photo: string | null;
  private_detail: string | null;
  status: ItemStatus;
  reported_by: string;
  created_at: string;
}

export interface DbClaim {
  id: string;
  item_id: string;
  claimant_id: string;
  claimant_name: string;
  claim_text: string;
  status: ClaimStatus;
  match_quality: MatchQuality | null;
  created_at: string;
  updated_at: string;
}

export interface DbChatMessage {
  id: string;
  claim_id: string;
  sender_id: string;
  sender_name: string;
  text: string;
  created_at: string;
}

export interface DbProfile {
  id: string;
  username: string;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: DbProfile };
      items: { Row: DbItem };
      claims: { Row: DbClaim };
      chat_messages: { Row: DbChatMessage };
    };
  };
}
