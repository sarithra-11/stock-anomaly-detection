"""
================================================================================
PARALLEL & DISTRIBUTED SYSTEMS (PDS) LAB PROJECT - TOPIC 5
Stock Market Data Analysis and Anomaly Detection
File 2: 1_sequential_baseline.py
================================================================================

PDS CONCEPT EXPLANATION:
------------------------
1. SEQUENTIAL (SINGLE-THREADED) BASELINE:
   This module implements a purely sequential execution model. It runs within
   a single Python process on a single CPU core without distributing tasks,
   spawning worker threads, or utilizing distributed partitions.

2. AMDAHL'S LAW & SPEEDUP BENCHMARKING:
   In parallel computing theory, evaluating parallel speedup (S = T_seq / T_par)
   requires a rigorous, unaccelerated sequential reference time (T_seq).
   Here, all operations—including group-by windowing, time-series shifting,
   trend classification, volatility aggregations, and Z-score anomaly detection—
   are processed sequentially row-by-row and symbol-by-symbol.

3. HARDWARE RESOURCE BOTTLENECK:
   Modern multicore processors feature 4, 8, or 16+ logical execution units.
   Running sequentially utilizes at most 1/N-th of total CPU capacity (e.g.,
   25% on a 4-core machine), while the remaining cores sit idle. This
   inefficiency motivates Apache Spark (distributed data parallelism) and
   ThreadPoolExecutor (concurrent task decomposition).
================================================================================
"""

import os
import json
import time
# pyrefly: ignore[missing-import]
import numpy as np
import pandas as pd


def run_sequential_analysis():
    print("=" * 70)
    print("STEP 1: SEQUENTIAL BASELINE ANALYSIS (SINGLE-THREADED PANDAS)")
    print("=" * 70)

    input_path = "cleaned_stocks.csv"
    output_path = "sequential_anomalies.csv"
    times_file = "execution_times.json"

    if not os.path.exists(input_path):
        raise FileNotFoundError(f"Cleaned stocks file not found: {input_path}. Run 0_preprocess.py first!")

    # -------------------------------------------------------------------------
    # TIMING COMMENCES: Strictly measuring sequential computation and I/O
    # -------------------------------------------------------------------------
    start_time = time.perf_counter()

    print(f"[*] [PDS Concept: Single-Core I/O] Loading '{input_path}' ...")
    df = pd.read_csv(
        input_path,
        dtype={
            'Date': str,
            'Symbol': str,
            'Name': str,
            'Open': float,
            'High': float,
            'Low': float,
            'Close': float,
            'Volume': float
        }
    )
    total_records = len(df)
    print(f"    -> Records loaded into memory: {total_records:,}")

    # Ensure dataset is ordered by Symbol and Date for correct sequential shifting
    print("[*] [PDS Concept: In-Memory Sequential Sorting] Verifying order ...")
    df.sort_values(by=['Symbol', 'Date'], ascending=[True, True], inplace=True)
    df.reset_index(drop=True, inplace=True)

    # 1. Calculate Prev_Close using groupby('Symbol') and shift(1)
    print("[*] Calculating Prev_Close, Price_Change, and Pct_Change sequentially ...")
    df['Prev_Close'] = df.groupby('Symbol')['Close'].shift(1)

    # 2. Price Change and Percentage Change
    df['Price_Change'] = df['Close'] - df['Prev_Close']
    df['Pct_Change'] = ((df['Close'] - df['Prev_Close']) / df['Prev_Close']) * 100.0

    # 3. Classify Trend: >1% = Upward, <-1% = Downward, else Stable
    print("[*] Classifying daily market trends (>1% Upward, <-1% Downward, else Stable) ...")
    conditions = [
        df['Pct_Change'] > 1.0,
        df['Pct_Change'] < -1.0
    ]
    choices = ['Upward', 'Downward']
    df['Trend'] = np.select(conditions, choices, default='Stable')

    # 4. Calculate mean and standard deviation of Pct_Change per symbol
    print("[*] Calculating statistical baseline (Mean & Std Dev of Pct_Change per symbol) ...")
    df['Mean_Pct_Change'] = df.groupby('Symbol')['Pct_Change'].transform('mean')
    df['Std_Pct_Change'] = df.groupby('Symbol')['Pct_Change'].transform('std')

    # 5. Calculate Z-Score = (Pct_Change - mean) / std
    print("[*] Calculating Z-Score for statistical outlier detection ...")
    df['Z_Score'] = (df['Pct_Change'] - df['Mean_Pct_Change']) / df['Std_Pct_Change']

    # 6. Flag anomalies where abs(Z_Score) > 2
    print("[*] Flagging market anomalies where |Z_Score| > 2.0 ...")
    df['Is_Anomaly'] = df['Z_Score'].abs() > 2.0

    # 7. Extract anomaly records and save to sequential_anomalies.csv
    anomalies_df = df[df['Is_Anomaly'] == True].copy()
    print(f"[*] Writing {len(anomalies_df):,} anomaly rows to '{output_path}' ...")
    anomalies_df.to_csv(output_path, index=False)

    # -------------------------------------------------------------------------
    # TIMING ENDS: Stop sequential benchmark clock
    # -------------------------------------------------------------------------
    end_time = time.perf_counter()
    execution_time = end_time - start_time

    # Persist timing for summary comparison in File 4
    timing_data = {}
    if os.path.exists(times_file):
        try:
            with open(times_file, "r") as f:
                timing_data = json.load(f)
        except Exception:
            timing_data = {}
    timing_data["sequential_seconds"] = round(execution_time, 4)
    timing_data["sequential_records"] = total_records
    timing_data["sequential_anomalies"] = len(anomalies_df)
    with open(times_file, "w") as f:
        json.dump(timing_data, f, indent=4)

    # Summary Output
    print("-" * 70)
    print("[+] SEQUENTIAL BASELINE EXECUTION SUMMARY:")
    print(f"    -> Total Records Processed : {total_records:,}")
    print(f"    -> Anomalies Detected      : {len(anomalies_df):,} ({len(anomalies_df)/total_records*100:.2f}% of data)")
    print(f"    -> Trend Breakdown         :")
    print(f"       - Upward   : {(df['Trend'] == 'Upward').sum():,}")
    print(f"       - Downward : {(df['Trend'] == 'Downward').sum():,}")
    print(f"       - Stable   : {(df['Trend'] == 'Stable').sum():,}")
    print(f"    -> Execution Time          : {execution_time:.4f} seconds")
    print(f"    -> Sequential Throughput   : {total_records / execution_time:,.0f} rows/sec")
    print("=" * 70 + "\n")

    return execution_time


if __name__ == "__main__":
    run_sequential_analysis()
