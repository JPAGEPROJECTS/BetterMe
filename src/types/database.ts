
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "habit_checks": {
                  Row: {
                    "created_at": string,"fecha": string,"habit_id": string,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"fecha": string,"habit_id": string,"id"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"fecha"?: string,"habit_id"?: string,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "habit_checks_habit_fk"
      columns: ["habit_id","user_id"]
isOneToOne: false
      referencedRelation: "habit_streaks"
      referencedColumns: ["habit_id","user_id"]
    },{
      foreignKeyName: "habit_checks_habit_fk"
      columns: ["habit_id","user_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"habits": {
                  Row: {
                    "archivado": boolean,"color": string,"created_at": string,"dias_semana": (number)[] | null,"frecuencia": Database["public"]['Enums']["habit_frequency"],"icono": string,"id": string,"nombre": string,"start_date": string,"tipo": Database["public"]['Enums']["habit_type"],"user_id": string,"veces_por_semana": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archivado"?: boolean,"color"?: string,"created_at"?: string,"dias_semana"?: (number)[] | null,"frecuencia"?: Database["public"]['Enums']["habit_frequency"],"icono"?: string,"id"?: string,"nombre": string,"start_date": string,"tipo": Database["public"]['Enums']["habit_type"],"user_id"?: string,"veces_por_semana"?: number | null
                  }
                  Update: {
                    "archivado"?: boolean,"color"?: string,"created_at"?: string,"dias_semana"?: (number)[] | null,"frecuencia"?: Database["public"]['Enums']["habit_frequency"],"icono"?: string,"id"?: string,"nombre"?: string,"start_date"?: string,"tipo"?: Database["public"]['Enums']["habit_type"],"user_id"?: string,"veces_por_semana"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"notification_log": {
                  Row: {
                    "enviado_en": string,"fecha_local": string,"habit_id": string | null,"id": string,"tipo": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enviado_en"?: string,"fecha_local": string,"habit_id"?: string | null,"id"?: string,"tipo": string,"user_id": string
                  }
                  Update: {
                    "enviado_en"?: string,"fecha_local"?: string,"habit_id"?: string | null,"id"?: string,"tipo"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_log_habit_id_fkey"
      columns: ["habit_id"]
isOneToOne: false
      referencedRelation: "habit_streaks"
      referencedColumns: ["habit_id"]
    },{
      foreignKeyName: "notification_log_habit_id_fkey"
      columns: ["habit_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"id": string,"max_notifs_dia": number,"nombre": string | null,"quiet_end": string,"quiet_start": string,"timezone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id": string,"max_notifs_dia"?: number,"nombre"?: string | null,"quiet_end"?: string,"quiet_start"?: string,"timezone"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"max_notifs_dia"?: number,"nombre"?: string | null,"quiet_end"?: string,"quiet_start"?: string,"timezone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"last_used_at": string | null,"p256dh": string,"user_agent": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"last_used_at"?: string | null,"p256dh": string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"last_used_at"?: string | null,"p256dh"?: string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"relapses": {
                  Row: {
                    "habit_id": string,"id": string,"nota": string | null,"ocurrido_en": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "habit_id": string,"id"?: string,"nota"?: string | null,"ocurrido_en"?: string,"user_id"?: string
                  }
                  Update: {
                    "habit_id"?: string,"id"?: string,"nota"?: string | null,"ocurrido_en"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "relapses_habit_fk"
      columns: ["habit_id","user_id"]
isOneToOne: false
      referencedRelation: "habit_streaks"
      referencedColumns: ["habit_id","user_id"]
    },{
      foreignKeyName: "relapses_habit_fk"
      columns: ["habit_id","user_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"reminders": {
                  Row: {
                    "created_at": string,"habit_id": string,"hora_fija": string | null,"id": string,"inteligente": boolean,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"habit_id": string,"hora_fija"?: string | null,"id"?: string,"inteligente"?: boolean,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"habit_id"?: string,"hora_fija"?: string | null,"id"?: string,"inteligente"?: boolean,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminders_habit_fk"
      columns: ["habit_id","user_id"]
isOneToOne: false
      referencedRelation: "habit_streaks"
      referencedColumns: ["habit_id","user_id"]
    },{
      foreignKeyName: "reminders_habit_fk"
      columns: ["habit_id","user_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id","user_id"]
    }
                  ]
                }
          }
          Views: {
            "habit_streaks": {
                  Row: {
                    "best_streak": number | null,"checks_semana": number | null,"completado_hoy": boolean | null,"current_streak": number | null,"habit_id": string,"hoy": string | null,"pendiente_hoy": boolean | null,"programado_hoy": boolean | null,"tipo": Database["public"]['Enums']["habit_type"],"ultima_recaida": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"relapses_local": {
                  Row: {
                    "fecha_local": string | null,"habit_id": string,"id": string,"nota": string | null,"ocurrido_en": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                           "fecha_local"?: never,"habit_id"?: string | null,"id"?: string | null,"nota"?: string | null,"ocurrido_en"?: string | null,"user_id"?: string | null
                         }
                        Update: {
                           "fecha_local"?: never,"habit_id"?: string | null,"id"?: string | null,"nota"?: string | null,"ocurrido_en"?: string | null,"user_id"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "relapses_habit_fk"
      columns: ["habit_id","user_id"]
isOneToOne: false
      referencedRelation: "habit_streaks"
      referencedColumns: ["habit_id","user_id"]
    },{
      foreignKeyName: "relapses_habit_fk"
      columns: ["habit_id","user_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id","user_id"]
    }
                  ]
                }
          }
          Functions: {
            "build_streaks_at":
{ Args: { "p_habit_id": string,"p_today": string }; Returns: {
              "best_streak": number,"current_streak": number
            }[]
                           },
"checks_by_weekday":
{ Args: { "p_days"?: number }; Returns: {
              "dia": number,"total": number
            }[]
                           },
"claim_notifications":
{ Args: { "p_now"?: string }; Returns: {
              "body": string,"habit_id": string,"tipo": string,"title": string,"url": string,"user_id": string
            }[]
                           },
"due_notifications":
{ Args: { "p_now"?: string }; Returns: {
              "body": string,"fecha_local": string,"habit_id": string,"prioridad": number,"tipo": string,"title": string,"url": string,"user_id": string
            }[]
                           },
"habit_completion_at":
{ Args: { "p_days"?: number,"p_habit_id": string,"p_today": string }; Returns: {
              "hechos": number,"programados": number
            }[]
                           },
"habit_stats":
{ Args: { "p_days"?: number }; Returns: {
              "best_streak": number,"current_streak": number,"habit_id": string,"hechos": number,"programados": number,"recaidas_periodo": number,"recaidas_total": number,"tipo": Database["public"]['Enums']["habit_type"],"total_checks": number
            }[]
                           },
"habit_streaks_at":
{ Args: { "p_habit_id": string,"p_today": string }; Returns: {
              "best_streak": number,"current_streak": number
            }[]
                           },
"in_quiet_hours":
{ Args: { "p_end": string,"p_start": string,"t": string }; Returns: boolean
                           },
"invoke_push_dispatch":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"is_valid_timezone":
{ Args: { "tz": string }; Returns: boolean
                           },
"quit_streaks_at":
{ Args: { "p_habit_id": string,"p_today": string }; Returns: {
              "best_streak": number,"current_streak": number
            }[]
                           },
"save_push_subscription":
{ Args: { "p_auth": string,"p_endpoint": string,"p_p256dh": string,"p_user_agent"?: string }; Returns: string
                           },
"scheduled_ordinal":
{ Args: { "d": string,"p_days": (number)[] }; Returns: number
                           },
"time_in_window":
{ Args: { "p_minutes"?: number,"p_start": string,"t": string }; Returns: boolean
                           },
"toggle_check":
{ Args: { "p_fecha"?: string,"p_habit_id": string }; Returns: boolean
                           },
"user_date":
{ Args: { "p_ts": string,"p_uid"?: string }; Returns: string
                           },
"user_today":
{ Args: { "p_uid"?: string }; Returns: string
                           }
          }
          Enums: {
            "habit_frequency": "daily"|"weekdays"|"times_per_week","habit_type": "build"|"quit"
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
            "habit_frequency": ["daily", "weekdays", "times_per_week"],"habit_type": ["build", "quit"]
          }
        }
} as const
