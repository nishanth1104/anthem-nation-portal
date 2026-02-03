import { createClient } from '@supabase/supabase-js';

// Hardcoded from .env to avoid dotenv dependency
const supabaseUrl = "https://hptwbovlxogxuhyawddg.supabase.co";
const supabaseKey = "sb_publishable_UO45d9CnaCabXVvhh3l6zw_xDdXI-L-";

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkProfiles() {
    const { data, error } = await supabase
        .from('profiles')
        .select('email, role, id, user_id, account_id');

    if (error) {
        console.error('Error fetching profiles:', error);
    } else {
        console.log('--- USER PROFILES ---');
        console.table(data);
    }
}

checkProfiles();
