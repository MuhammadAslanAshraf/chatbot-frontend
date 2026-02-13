import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.BASEURL;
const supabaseAnonKey = import.meta.env.ANONKEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
