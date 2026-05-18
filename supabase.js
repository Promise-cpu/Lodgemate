// supabase.js
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'

const supabaseUrl = 'https://gyhlloqjriupucdxuqay.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5aGxsb3Fqcml1cHVjZHh1cWF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwMjg4OTIsImV4cCI6MjA5NDYwNDg5Mn0.4V8YXHThU8jVwFryGwP4AIssf9YlmsQ9rxTcrvPRYbw'

export const supabase = createClient(supabaseUrl, supabaseKey)