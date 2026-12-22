alter table print_jobs add done_at timestamptz, add files_deleted_at timestamptz;
insert into storage.buckets(id,name,public,file_size_limit) values('public','public',true,2097152);
