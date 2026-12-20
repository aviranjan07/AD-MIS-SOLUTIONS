-- Speeds up loading an enquiry's notes in newest-first order.
CREATE INDEX IF NOT EXISTS idx_enquiry_notes_enquiry_id_created_at_desc
  ON public.enquiry_notes (enquiry_id, created_at DESC);

COMMENT ON INDEX public.idx_enquiry_notes_enquiry_id_created_at_desc IS
  'Supports filtering notes by enquiry_id and returning them by created_at newest first.';

-- Supports follow-up date filters while excluding rows with no scheduled follow-up.
CREATE INDEX IF NOT EXISTS idx_enquiries_follow_up_date_not_null
  ON public.enquiries (follow_up_date)
  WHERE follow_up_date IS NOT NULL;

COMMENT ON INDEX public.idx_enquiries_follow_up_date_not_null IS
  'Supports follow-up date filtering for enquiries that have a scheduled follow-up.';
