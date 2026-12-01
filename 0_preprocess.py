"""
================================================================================
PARALLEL & DISTRIBUTED SYSTEMS (PDS) LAB PROJECT - TOPIC 5
Stock Market Data Analysis and Anomaly Detection
File 1: 0_preprocess.py
================================================================================

PDS CONCEPT EXPLANATION:
------------------------
In real-world Parallel and Distributed Systems (e.g., Apache Spark clusters,
HPC compute nodes, cloud data warehouses), raw input data is frequently dirty,
heterogeneous, unindexed, or missing essential reference metadata.

If raw, uncleaned data is directly fed into distributed nodes:
1. Skewed or corrupted records cause executor node failures and task retries.
2. Unnecessary columns waste network shuffle bandwidth and distributed memory.
3. Out-of-order partitions lead to massive cross-node shuffle overheads when
   building partitioned time-series windows.

Therefore, data preprocessing establishes a standardized, validated, and sorted
baseline dataset ('cleaned_stocks.csv') that is primed for both sequential
benchmarks and distributed partitioning across Spark worker cores.
================================================================================
"""

import os
import sys
import time
import pandas as pd


def preprocess_data():
    print("=" * 70)
    print("STEP 0: DATA PREPROCESSING & STANDARDIZATION")
    print("=" * 70)

    start_time = time.perf_counter()

    # Paths (relative to current directory)
    stocks_path = "sp500_stocks.csv"
    companies_path = "sp500_companies.csv"
    output_path = "cleaned_stocks.csv"

    # Verify input files exist
    if not os.path.exists(stocks_path):
        raise FileNotFoundError(f"Stocks file not found: {stocks_path}")
    if not os.path.exists(companies_path):
        raise FileNotFoundError(f"Companies file not found: {companies_path}")

    print(f"[*] Reading stocks dataset: {stocks_path} ...")
    stocks_df = pd.read_csv(stocks_path)
    raw_rows = len(stocks_df)
    print(f"    -> Raw stocks records loaded: {raw_rows:,}")

    print(f"[*] Reading company metadata: {companies_path} ...")
    companies_df = pd.read_csv(companies_path)
    print(f"    -> Companies records loaded: {len(companies_df):,}")

    # Build Symbol-to-Company Name mapping dictionary
    # Prefer 'Shortname' for clean display; fallback to 'Longname' or 'Symbol'
    if 'Shortname' in companies_df.columns:
        symbol_to_name = dict(zip(companies_df['Symbol'], companies_df['Shortname']))
    elif 'Longname' in companies_df.columns:
        symbol_to_name = dict(zip(companies_df['Symbol'], companies_df['Longname']))
    elif 'Name' in companies_df.columns:
        symbol_to_name = dict(zip(companies_df['Symbol'], companies_df['Name']))
    else:
        symbol_to_name = dict(zip(companies_df['Symbol'], companies_df['Symbol']))

    print(f"[*] Mapping company names using lookup dictionary ({len(symbol_to_name)} symbols) ...")
    stocks_df['Name'] = stocks_df['Symbol'].map(symbol_to_name).fillna(stocks_df['Symbol'])

    # Drop rows with missing values in 'Close' or 'Volume'
    print("[*] Filtering missing values in 'Close' or 'Volume' ...")
    initial_count = len(stocks_df)
    cleaned_df = stocks_df.dropna(subset=['Close', 'Volume']).copy()
    dropped_count = initial_count - len(cleaned_df)
    print(f"    -> Dropped {dropped_count:,} incomplete rows ({len(cleaned_df):,} valid rows remaining)")

    # Ensure required columns are present and properly typed
    target_columns = ['Date', 'Symbol', 'Name', 'Open', 'High', 'Low', 'Close', 'Volume']
    for col in ['Open', 'High', 'Low', 'Close', 'Volume']:
        if col in cleaned_df.columns:
            cleaned_df[col] = pd.to_numeric(cleaned_df[col], errors='coerce')
    cleaned_df['Date'] = cleaned_df['Date'].astype(str)
    cleaned_df['Symbol'] = cleaned_df['Symbol'].astype(str)
    cleaned_df['Name'] = cleaned_df['Name'].astype(str)

    # Drop any remaining NaNs after numeric coercion
    cleaned_df = cleaned_df.dropna(subset=['Close', 'Volume'])

    # Ensure exact column selection and ordering
    cleaned_df = cleaned_df[target_columns]

    # Sort strictly by Symbol and Date for consistent temporal window calculations
    print("[*] Sorting dataset by Symbol and Date (ascending) ...")
    cleaned_df.sort_values(by=['Symbol', 'Date'], ascending=[True, True], inplace=True)
    cleaned_df.reset_index(drop=True, inplace=True)

    # Save cleaned dataset
    print(f"[*] Writing cleaned data to '{output_path}' ...")
    cleaned_df.to_csv(output_path, index=False)

    end_time = time.perf_counter()
    elapsed_time = end_time - start_time

    print("-" * 70)
    print(f"[+] PREPROCESSING COMPLETE")
    print(f"    -> Final Cleaned Rows   : {len(cleaned_df):,}")
    print(f"    -> Unique Stock Symbols : {cleaned_df['Symbol'].nunique()}")
    print(f"    -> Date Range           : {cleaned_df['Date'].min()} to {cleaned_df['Date'].max()}")
    print(f"    -> Output File Size     : {os.path.getsize(output_path) / (1024 * 1024):.2f} MB")
    print(f"    -> Preprocessing Time   : {elapsed_time:.4f} seconds")
    print("=" * 70 + "\n")

    return elapsed_time


if __name__ == "__main__":
    preprocess_data()
