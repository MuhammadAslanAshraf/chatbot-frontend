import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://tcrtiqwxhwespakkihyq.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRjcnRpcXd4aHdlc3Bha2tpaHlxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA3MTM0ODAsImV4cCI6MjA4NjI4OTQ4MH0.EHVWo63DSG-LK45joWspeemxRvQTC6_VVCipsfRWjMg";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
