--
-- PostgreSQL database dump
--

-- Dumped from database version 16.9 (84ade85)
-- Dumped by pg_dump version 16.9

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: customers; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.customers (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    name text NOT NULL,
    phone text NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.customers OWNER TO neondb_owner;

--
-- Name: orders; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.orders (
    id character varying DEFAULT (((('TW'::text || EXTRACT(year FROM now())) || lpad((EXTRACT(month FROM now()))::text, 2, '0'::text)) || lpad((EXTRACT(day FROM now()))::text, 2, '0'::text)) || lpad((floor((random() * (1000)::double precision)))::text, 3, '0'::text)) NOT NULL,
    customer_name text NOT NULL,
    customer_phone text NOT NULL,
    customer_email text NOT NULL,
    passenger_count integer NOT NULL,
    trip_name text NOT NULL,
    trip_code text NOT NULL,
    start_date text NOT NULL,
    end_date text NOT NULL,
    cost_price text NOT NULL,
    selling_price text NOT NULL,
    profit text NOT NULL,
    profit_margin text NOT NULL,
    status text DEFAULT '待確認'::text NOT NULL,
    terms text DEFAULT ''::text,
    notes text DEFAULT ''::text,
    source text DEFAULT '網站'::text NOT NULL,
    created_by text DEFAULT '系統'::text NOT NULL,
    region text,
    customer_notes text DEFAULT ''::text,
    internal_notes text DEFAULT ''::text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    cancellation_policy text DEFAULT ''::text,
    important_notes text DEFAULT ''::text,
    vehicle_date text DEFAULT ''::text NOT NULL,
    reminder_sent timestamp without time zone,
    vehicle_dates json DEFAULT '[]'::json NOT NULL
);


ALTER TABLE public.orders OWNER TO neondb_owner;

--
-- Name: sheets_sync; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.sheets_sync (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    last_sync timestamp without time zone DEFAULT now(),
    status text NOT NULL,
    error_message text
);


ALTER TABLE public.sheets_sync OWNER TO neondb_owner;

--
-- Name: system_settings; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.system_settings (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    company_name text DEFAULT '緣點旅行社股份有限公司'::text NOT NULL,
    company_phone text DEFAULT ''::text NOT NULL,
    company_email text DEFAULT 'info@thaiwonder.tw'::text NOT NULL,
    company_address text DEFAULT '台北市中正區北平東路24號6樓之7'::text NOT NULL,
    license_number text DEFAULT '交觀甲841800'::text NOT NULL,
    insurance_number text DEFAULT '品保北2543'::text NOT NULL,
    company_logo text,
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.system_settings OWNER TO neondb_owner;

--
-- Name: trips; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.trips (
    id character varying NOT NULL,
    name text NOT NULL,
    code text NOT NULL,
    base_price text NOT NULL,
    description text
);


ALTER TABLE public.trips OWNER TO neondb_owner;

--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.customers (id, email, name, phone, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.orders (id, customer_name, customer_phone, customer_email, passenger_count, trip_name, trip_code, start_date, end_date, cost_price, selling_price, profit, profit_margin, status, terms, notes, source, created_by, region, customer_notes, internal_notes, created_at, updated_at, cancellation_policy, important_notes, vehicle_date, reminder_sent, vehicle_dates) FROM stdin;
TW20250812996	姜惟傑	0980908548	akwai75@gmail.com	2	傳統水上市集美食一日遊	TH-FM-1D	2025-08-15	2025-08-15	1100	1800.00	700.00	38.89	待確認			網路訂單	威利	新北市			2025-08-12 17:19:15.213937	2025-08-12 17:20:11.851	出發前7天內取消收取50%手續費，出發前3天內取消收取100%手續費	請攜帶有效護照及簽證，建議提前2小時抵達機場	2025-08-16	\N	["2025-08-16"]
TW20250831802	前端真實測試	0999888777	final@test.com	50	傳統水上市集美食一日遊	TH-FM-1D	2025-09-10	2025-09-10	1000	10000	9000.00	90.00	待確認			網路訂單	123	123			2025-08-31 20:51:27.121446	2025-09-01 11:02:58.433	出發前7天內取消收取50%手續費，出發前3天內取消收取100%手續費	請攜帶有效護照及簽證，建議提前2小時抵達機場		\N	[]
\.


--
-- Data for Name: sheets_sync; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.sheets_sync (id, last_sync, status, error_message) FROM stdin;
\.


--
-- Data for Name: system_settings; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.system_settings (id, company_name, company_phone, company_email, company_address, license_number, insurance_number, company_logo, updated_at) FROM stdin;
default	緣點旅行社股份有限公司	02-12345678	info@thaiwonder.tw	台北市中正區北平東路24號6樓之7	交觀甲841800	品保北2543	\N	2025-08-11 17:42:05.359
\.


--
-- Data for Name: trips; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.trips (id, name, code, base_price, description) FROM stdin;
1	包車客製化	TH-CUSTOM	3000.00	專業司機包車服務，可依客戶需求客製化行程路線
2	傳統水上市集美食一日遊	TH-FM-1D	1800.00	探訪泰國傳統水上市集，品嚐道地美食與體驗在地文化
3	水上市場經典一日遊	TH-WM-1D	1600.00	參觀著名水上市場，體驗泰式水上交易文化
4	三頭象神博物館與暹羅古城一日遊	TH-ES-1D	2200.00	參觀壯觀的三頭象神博物館及暹羅古城歷史文化景點
5	賽佛瑞動物園+巧克力村一日遊	TH-SZ-1D	2000.00	動物園野生動物體驗加上巧克力村甜蜜之旅
6	大城全景探索一日遊	TH-AY-1D	1900.00	探索大城古都全景，感受泰國古王朝的歷史魅力
7	大城古老遺跡探索一日遊（含導遊）	TH-AYG-1D	2500.00	專業導遊帶領深度探索大城古老遺跡與歷史文化
8	大城夢幻打卡一日遊	TH-AYP-1D	1700.00	大城古都網美打卡景點巡禮，拍攝夢幻照片
9	野生動物園網美打卡一日遊	TH-WZ-1D	2100.00	野生動物園拍攝體驗，與動物親密互動打卡
10	繽紛芭達雅網美打卡一日遊	TH-PT-1D	2300.00	芭達雅熱門打卡景點巡禮，繽紛海濱風光攝影
11	綠山動物園追星小河馬一日遊	TH-GZ-1D	1800.00	綠山動物園明星小河馬互動體驗一日遊
12	清邁探索一日遊	TH-CM-1D	2400.00	清邁古城文化探索，寺廟與傳統市集巡禮
13	清萊經典一日遊	TH-CR-1D	2600.00	清萊經典景點巡禮，包含白廟、藍廟等著名景點
\.


--
-- Name: customers customers_email_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_email_unique UNIQUE (email);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: sheets_sync sheets_sync_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.sheets_sync
    ADD CONSTRAINT sheets_sync_pkey PRIMARY KEY (id);


--
-- Name: system_settings system_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.system_settings
    ADD CONSTRAINT system_settings_pkey PRIMARY KEY (id);


--
-- Name: trips trips_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.trips
    ADD CONSTRAINT trips_pkey PRIMARY KEY (id);


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO neon_superuser WITH GRANT OPTION;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT ALL ON TABLES TO neon_superuser WITH GRANT OPTION;


--
-- PostgreSQL database dump complete
--

