import { createClient } from
"https://esm.sh/@supabase/supabase-js@2";


const SUPABASE_URL = "https://rcnyriksotbfthrkeqag.supabase.co";

const SUPABASE_KEY = "sb_publishable_fqg34pPql5v5Q3yoybLenA_uPMJB_Ww";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase conectado!");
