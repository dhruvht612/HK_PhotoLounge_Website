
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "albums": {
                  Row: {
                    "cover_photo_id": string | null,"description": string,"gallery_id": string,"id": string,"position": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cover_photo_id"?: string | null,"description"?: string,"gallery_id": string,"id"?: string,"position"?: number,"title": string
                  }
                  Update: {
                    "cover_photo_id"?: string | null,"description"?: string,"gallery_id"?: string,"id"?: string,"position"?: number,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "albums_cover_photo_id_fkey"
      columns: ["cover_photo_id"]
isOneToOne: false
      referencedRelation: "photos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "albums_gallery_id_fkey"
      columns: ["gallery_id"]
isOneToOne: false
      referencedRelation: "galleries"
      referencedColumns: ["id"]
    }
                  ]
                },"availability": {
                  Row: {
                    "ends": string,"id": number,"starts": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ends": string,"id"?: never,"starts": string,"weekday": number
                  }
                  Update: {
                    "ends"?: string,"id"?: never,"starts"?: string,"weekday"?: number
                  }
                  Relationships: [
                    
                  ]
                },"booking_settings": {
                  Row: {
                    "buffer_minutes": number,"change_notice_hours": number,"id": boolean,"max_days_ahead": number,"max_open_bookings": number,"min_notice_hours": number,"slot_minutes": number,"timezone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "buffer_minutes"?: number,"change_notice_hours"?: number,"id"?: boolean,"max_days_ahead"?: number,"max_open_bookings"?: number,"min_notice_hours"?: number,"slot_minutes"?: number,"timezone"?: string
                  }
                  Update: {
                    "buffer_minutes"?: number,"change_notice_hours"?: number,"id"?: boolean,"max_days_ahead"?: number,"max_open_bookings"?: number,"min_notice_hours"?: number,"slot_minutes"?: number,"timezone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"bookings": {
                  Row: {
                    "busy": unknown,"client_id": string,"contact_phone": string,"created_at": string,"ends_at": string,"id": string,"location": string,"participants": number | null,"requests": string,"rescheduled_from": string | null,"service_id": string,"starts_at": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "busy": unknown,"client_id": string,"contact_phone"?: string,"created_at"?: string,"ends_at": string,"id"?: string,"location": string,"participants"?: number | null,"requests"?: string,"rescheduled_from"?: string | null,"service_id": string,"starts_at": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "busy"?: unknown,"client_id"?: string,"contact_phone"?: string,"created_at"?: string,"ends_at"?: string,"id"?: string,"location"?: string,"participants"?: number | null,"requests"?: string,"rescheduled_from"?: string | null,"service_id"?: string,"starts_at"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_rescheduled_from_fkey"
      columns: ["rescheduled_from"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "admin_read_at": string,"booking_id": string | null,"client_id": string,"client_read_at": string,"created_at": string,"id": string,"last_from_admin": boolean,"last_message": string,"last_message_at": string,"subject": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_read_at"?: string,"booking_id"?: string | null,"client_id": string,"client_read_at"?: string,"created_at"?: string,"id"?: string,"last_from_admin"?: boolean,"last_message"?: string,"last_message_at"?: string,"subject": string
                  }
                  Update: {
                    "admin_read_at"?: string,"booking_id"?: string | null,"client_id"?: string,"client_read_at"?: string,"created_at"?: string,"id"?: string,"last_from_admin"?: boolean,"last_message"?: string,"last_message_at"?: string,"subject"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"days_off": {
                  Row: {
                    "day": string,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"reason"?: string
                  }
                  Update: {
                    "day"?: string,"reason"?: string
                  }
                  Relationships: [
                    
                  ]
                },"download_logs": {
                  Row: {
                    "client_id": string,"created_at": string,"gallery_id": string | null,"id": string,"name": string,"photo_id": string | null,"photos": number,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"gallery_id"?: string | null,"id"?: string,"name": string,"photo_id"?: string | null,"photos"?: number,"version": string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"gallery_id"?: string | null,"id"?: string,"name"?: string,"photo_id"?: string | null,"photos"?: number,"version"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "download_logs_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "download_logs_gallery_id_fkey"
      columns: ["gallery_id"]
isOneToOne: false
      referencedRelation: "galleries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "download_logs_photo_id_fkey"
      columns: ["photo_id"]
isOneToOne: false
      referencedRelation: "photos"
      referencedColumns: ["id"]
    }
                  ]
                },"download_tickets": {
                  Row: {
                    "client_id": string,"expires_at": string,"id": string,"name": string,"photo_ids": (string)[],"used_at": string | null,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"expires_at"?: string,"id"?: string,"name": string,"photo_ids": (string)[],"used_at"?: string | null,"version": string
                  }
                  Update: {
                    "client_id"?: string,"expires_at"?: string,"id"?: string,"name"?: string,"photo_ids"?: (string)[],"used_at"?: string | null,"version"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "download_tickets_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"galleries": {
                  Row: {
                    "booking_id": string | null,"client_id": string,"cover_photo_id": string | null,"created_at": string,"description": string,"expires_on": string | null,"id": string,"published_at": string | null,"select_by": string | null,"selection_limit": number | null,"service_id": string | null,"shoot_date": string | null,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id"?: string | null,"client_id": string,"cover_photo_id"?: string | null,"created_at"?: string,"description"?: string,"expires_on"?: string | null,"id"?: string,"published_at"?: string | null,"select_by"?: string | null,"selection_limit"?: number | null,"service_id"?: string | null,"shoot_date"?: string | null,"status"?: string,"title": string
                  }
                  Update: {
                    "booking_id"?: string | null,"client_id"?: string,"cover_photo_id"?: string | null,"created_at"?: string,"description"?: string,"expires_on"?: string | null,"id"?: string,"published_at"?: string | null,"select_by"?: string | null,"selection_limit"?: number | null,"service_id"?: string | null,"shoot_date"?: string | null,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "galleries_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "galleries_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "galleries_cover_photo_id_fkey"
      columns: ["cover_photo_id"]
isOneToOne: false
      referencedRelation: "photos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "galleries_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"conversation_id": string,"created_at": string,"from_admin": boolean,"id": string,"sender_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"conversation_id": string,"created_at"?: string,"from_admin": boolean,"id"?: string,"sender_id"?: string | null
                  }
                  Update: {
                    "body"?: string,"conversation_id"?: string,"created_at"?: string,"from_admin"?: boolean,"id"?: string,"sender_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string,"created_at": string,"emailed_at": string | null,"id": string,"kind": string,"link": string,"read_at": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"created_at"?: string,"emailed_at"?: string | null,"id"?: string,"kind": string,"link": string,"read_at"?: string | null,"title": string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"emailed_at"?: string | null,"id"?: string,"kind"?: string,"link"?: string,"read_at"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"photo_favourites": {
                  Row: {
                    "client_id": string,"created_at": string,"photo_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id"?: string,"created_at"?: string,"photo_id": string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"photo_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "photo_favourites_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photo_favourites_photo_id_fkey"
      columns: ["photo_id"]
isOneToOne: false
      referencedRelation: "photos"
      referencedColumns: ["id"]
    }
                  ]
                },"photo_selections": {
                  Row: {
                    "client_id": string,"gallery_id": string,"id": string,"note": string,"status": string,"submissions": NonNullable<Json>,"submitted_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"gallery_id": string,"id"?: string,"note"?: string,"status"?: string,"submissions"?: NonNullable<Json>,"submitted_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "client_id"?: string,"gallery_id"?: string,"id"?: string,"note"?: string,"status"?: string,"submissions"?: NonNullable<Json>,"submitted_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "photo_selections_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photo_selections_gallery_id_fkey"
      columns: ["gallery_id"]
isOneToOne: true
      referencedRelation: "galleries"
      referencedColumns: ["id"]
    }
                  ]
                },"photos": {
                  Row: {
                    "album_id": string | null,"approved_at": string | null,"bytes": number,"created_at": string,"file_name": string,"gallery_id": string,"height": number,"id": string,"meta": NonNullable<Json>,"original_path": string,"position": number,"preview_path": string,"thumb_path": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "album_id"?: string | null,"approved_at"?: string | null,"bytes": number,"created_at"?: string,"file_name": string,"gallery_id": string,"height": number,"id"?: string,"meta"?: NonNullable<Json>,"original_path": string,"position"?: number,"preview_path": string,"thumb_path": string,"width": number
                  }
                  Update: {
                    "album_id"?: string | null,"approved_at"?: string | null,"bytes"?: number,"created_at"?: string,"file_name"?: string,"gallery_id"?: string,"height"?: number,"id"?: string,"meta"?: NonNullable<Json>,"original_path"?: string,"position"?: number,"preview_path"?: string,"thumb_path"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "photos_album_id_gallery_id_fkey"
      columns: ["album_id","gallery_id"]
isOneToOne: false
      referencedRelation: "albums"
      referencedColumns: ["id","gallery_id"]
    },{
      foreignKeyName: "photos_gallery_id_fkey"
      columns: ["gallery_id"]
isOneToOne: false
      referencedRelation: "galleries"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"created_at": string,"email": string,"email_bookings": boolean,"email_galleries": boolean,"email_messages": boolean,"full_name": string,"id": string,"phone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"created_at"?: string,"email"?: string,"email_bookings"?: boolean,"email_galleries"?: boolean,"email_messages"?: boolean,"full_name"?: string,"id": string,"phone"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"created_at"?: string,"email"?: string,"email_bookings"?: boolean,"email_galleries"?: boolean,"email_messages"?: boolean,"full_name"?: string,"id"?: string,"phone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"selection_items": {
                  Row: {
                    "comment": string,"created_at": string,"photo_id": string,"selection_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comment"?: string,"created_at"?: string,"photo_id": string,"selection_id": string
                  }
                  Update: {
                    "comment"?: string,"created_at"?: string,"photo_id"?: string,"selection_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "selection_items_photo_id_fkey"
      columns: ["photo_id"]
isOneToOne: false
      referencedRelation: "photos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "selection_items_selection_id_fkey"
      columns: ["selection_id"]
isOneToOne: false
      referencedRelation: "photo_selections"
      referencedColumns: ["id"]
    }
                  ]
                },"services": {
                  Row: {
                    "active": boolean,"duration_minutes": number,"id": string,"max_participants": number | null,"position": number,"selection_limit": number | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"duration_minutes": number,"id": string,"max_participants"?: number | null,"position"?: number,"selection_limit"?: number | null,"title": string
                  }
                  Update: {
                    "active"?: boolean,"duration_minutes"?: number,"id"?: string,"max_participants"?: number | null,"position"?: number,"selection_limit"?: number | null,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_roles": {
                  Row: {
                    "role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "role"?: string,"user_id": string
                  }
                  Update: {
                    "role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "book_session":
{ Args: { "p_location": string,"p_participants"?: number,"p_phone"?: string,"p_requests"?: string,"p_service": string,"p_starts_at": string }; Returns: string
                           },
"cancel_booking":
{ Args: { "p_id": string }; Returns: undefined
                           },
"complete_booking":
{ Args: { "p_id": string }; Returns: undefined
                           },
"open_slots":
{ Args: { "p_from": string,"p_moving"?: string,"p_service": string,"p_to": string }; Returns: string[]
                           },
"read_conversation":
{ Args: { "p_conversation": string }; Returns: undefined
                           },
"redeem_ticket":
{ Args: { "p_id": string }; Returns: {
              "file_name": string,"path": string,"version": string,"zip_name": string
            }[]
                           },
"request_download":
{ Args: { "p_photo": string,"p_version": string }; Returns: {
              "bucket": string,"name": string,"path": string
            }[]
                           },
"request_zip":
{ Args: { "p_album"?: string,"p_gallery": string,"p_version": string }; Returns: string
                           },
"reschedule_booking":
{ Args: { "p_id": string,"p_starts_at": string }; Returns: string
                           },
"send_message":
{ Args: { "p_body": string,"p_conversation": string }; Returns: undefined
                           },
"set_selected":
{ Args: { "p_on": boolean,"p_photo": string }; Returns: undefined
                           },
"set_selection_comment":
{ Args: { "p_comment": string,"p_photo": string }; Returns: undefined
                           },
"start_conversation":
{ Args: { "p_body": string,"p_booking"?: string,"p_client"?: string,"p_subject": string }; Returns: string
                           },
"submit_selection":
{ Args: { "p_gallery": string,"p_note"?: string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
