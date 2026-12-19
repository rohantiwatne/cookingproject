export type Database = {
  public: {
    Tables: {
      service_areas: {
        Row: {
          id: string;
          name: string;
          city: string;
          state: string;
          postal_codes: string[];
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          city: string;
          state: string;
          postal_codes?: string[];
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          city?: string;
          state?: string;
          postal_codes?: string[];
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      customer_profiles: {
        Row: {
          user_id: string;
          full_name: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          full_name: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          full_name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      customer_addresses: {
        Row: {
          id: string;
          user_id: string;
          label: string;
          address_line_1: string;
          address_line_2: string | null;
          landmark: string | null;
          city: string;
          state: string;
          postal_code: string;
          is_default: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          label: string;
          address_line_1: string;
          address_line_2?: string | null;
          landmark?: string | null;
          city: string;
          state: string;
          postal_code: string;
          is_default?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          label?: string;
          address_line_1?: string;
          address_line_2?: string | null;
          landmark?: string | null;
          city?: string;
          state?: string;
          postal_code?: string;
          is_default?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      set_default_customer_address: {
        Args: { address_id: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
