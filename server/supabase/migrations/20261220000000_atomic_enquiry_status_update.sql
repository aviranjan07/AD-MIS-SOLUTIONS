-- Update an enquiry status and write its history record in one transaction.
-- The enquiry ID is accepted as text so this function does not assume its
-- underlying PostgreSQL type; it is compared with the existing ID as text.
CREATE OR REPLACE FUNCTION public.update_enquiry_status_atomic(
  p_enquiry_id text,
  p_new_status text,
  p_changed_by_email text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_enquiry public.enquiries%ROWTYPE;
  v_updated public.enquiries%ROWTYPE;
  v_old_status public.enquiries.status%TYPE;
  v_new_status public.enquiries.status%TYPE;
BEGIN
  IF p_new_status IS NULL OR p_new_status NOT IN (
    'New',
    'Contacted',
    'In Progress',
    'Converted',
    'Lost'
  ) THEN
    RAISE EXCEPTION 'Invalid enquiry status';
  END IF;

  v_new_status := p_new_status;

  SELECT e.*
    INTO v_enquiry
    FROM public.enquiries AS e
   WHERE e.id::text = p_enquiry_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_old_status := COALESCE(v_enquiry.status, 'New');

  IF v_old_status = v_new_status THEN
    RETURN jsonb_build_object(
      'changed', false,
      'enquiry', jsonb_build_object(
        'id', v_enquiry.id,
        'status', v_enquiry.status
      )
    );
  END IF;

  UPDATE public.enquiries AS e
     SET status = v_new_status,
         updated_at = pg_catalog.now()
   WHERE e.id = v_enquiry.id
   RETURNING e.* INTO v_updated;

  INSERT INTO public.enquiry_status_history (
    enquiry_id,
    old_status,
    new_status,
    changed_by_email
  ) VALUES (
    v_updated.id,
    v_old_status,
    v_new_status,
    p_changed_by_email
  );

  RETURN jsonb_build_object(
    'changed', true,
    'enquiry', jsonb_build_object(
      'id', v_updated.id,
      'status', v_updated.status,
      'updated_at', v_updated.updated_at
    )
  );
END;
$$;

-- Supabase's backend service role can call the RPC. Browser-facing roles cannot.
REVOKE ALL ON FUNCTION public.update_enquiry_status_atomic(text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_enquiry_status_atomic(text, text, text)
  TO service_role;
