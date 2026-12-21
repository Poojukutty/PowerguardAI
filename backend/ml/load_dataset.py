# pip install pyarrow fsspec aiohttp requests pandas
import fsspec, pyarrow as pa, pyarrow.parquet as pq, requests

MANIFEST = "https://app.ideascore.online/api/public/downloads/m/eyJvIjoicGFuaWl0IiwiZiI6ImRzOmRsXzIyOGY0NGM1NzY5MyIsInAiOiJmZWVkIiwiZSI6MTc5ODA0MDg1NCwicyI6ImRzbTphcHBsXzg3M2NjZDA4MzNhZjpvZGlzaGEtZW5lcmd5LWlubm92YXRpb24taGFja2F0aG9uLTIwMjc6ZGxfMjI4ZjQ0YzU3NjkzOjAifQ.mF1rlX67dF3-XThdXhTvXPDfylYw6h6WKT_zVxyYOaQ"
files = requests.get(MANIFEST, timeout=60).json()["files"]   # path, size and url of every file
http = fsspec.filesystem("https")

def read(part="", columns=None):
    """Reads only the columns (and row groups) it needs, straight from storage."""
    tables = []
    for f in files:
        if f["path"].endswith(".parquet") and part in f["path"]:
            with http.open(f["url"], "rb", block_size=8 * 2**20) as fh:
                tables.append(pq.read_table(fh, columns=columns))
    return pa.concat_tables(tables).to_pandas()

train = read("/train/")
val = read("/val/")
response_rules = read("/reference/")

print("\n========== OFFICIAL DATASET SPLITS ==========")
print("Training data:", train.shape)
print("Validation data:", val.shape)

print("\n========== OFFICIAL RESPONSE TIME RULES ==========")
print(response_rules.to_string(index=False))
print(train.shape)
print("Dataset Shape:", train.shape)
print("\nDataset Columns:")
print(train.columns.tolist())

print("\nDataset Data Types:")
print(train.dtypes)

print("\nFirst 5 Records:")
print(train.head())

print("\n========== DATASET ANALYSIS ==========")

# 1. Missing values
print("\nMissing Values:")
print(train.isnull().sum())

# 2. Duplicate complaint IDs
print("\nDuplicate Complaint IDs:")
print(train["complaint_id"].duplicated().sum())

# 3. Complaint type distribution
print("\nComplaint Types:")
print(train["complaint_type"].value_counts())

# 4. Complaint status distribution
print("\nComplaint Status:")
print(train["complaint_status"].value_counts())

# 5. Resolving office distribution
print("\nResolving Offices:")
print(train["office_that_resolved_it"].value_counts())

# 6. Complaint categories
print("\nConsumer Categories:")
print(train["category"].value_counts())

# 7. Date range
print("\nComplaint Date Range:")
print(train["complaint_date"].min())
print(train["complaint_date"].max())

# 8. Completion time examples
print("\nCompletion Time Examples:")
print(train["completion_time"].value_counts().head(15))

# 9. Sample records
print("\nSample Records:")
print(train.head(10).to_string(index=False))

print("\n========== ANALYSIS COMPLETED ==========")

print("\n========== COMPLETION DATA CHECK ==========")

df = train.copy()

df["completion_date_difference"] = (
    df["completion_by_date"] - df["complaint_date"]
).dt.days

print("\nCompletion date difference (days):")
print(df["completion_date_difference"].describe())

print("\nCompletion date difference distribution:")
print(df["completion_date_difference"].value_counts().sort_index().head(20))

print("\nMissing completion dates:")
print(df["completion_by_date"].isnull().sum())

print("\nMidnight completion times:")
print((df["completion_time"] == "00:00:00").sum())

print("\nComplaint status counts:")
print(df["complaint_status"].value_counts())

print("\n========== COMPLETION CHECK FINISHED ==========")

print("\n========== OFFICIAL DATASET FILES ==========")

for file in files:
    if file["path"].endswith(".parquet"):
        print(
            "Path:", file["path"],
            "| Size:", file["size"]
        )

print("\n========== FILE CHECK COMPLETED ==========")
print("\n========== OFFICIAL RESPONSE TIME RULES ==========")

rules = read("response_time_rules")

print("Rules Shape:", rules.shape)
print("\nRules Columns:")
print(rules.columns.tolist())

print("\nComplete Rules:")
print(rules.to_string(index=False))

print("\n========== RULES CHECK COMPLETED ==========")
print("\n========== VALIDATION DATA ANALYSIS ==========")

print("\nValidation Complaint Types:")
print(val["complaint_type"].value_counts())

print("\nValidation Resolving Offices:")
print(val["office_that_resolved_it"].value_counts())

print("\nValidation Complaint Subtypes:")
print(val["complaint_sub_type"].value_counts())

print("\nValidation Missing Values:")
print(val.isnull().sum())

print("\n========== VALIDATION CHECK COMPLETED ==========")