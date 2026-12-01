"""
================================================================================
PARALLEL & DISTRIBUTED SYSTEMS (PDS) LAB PROJECT - TOPIC 5
Stock Market Data Analysis and Anomaly Detection
File 4: 3_multithread_analysis.py
================================================================================

PDS CONCEPT EXPLANATION:
------------------------
1. SHARED-MEMORY MULTITHREADING (ThreadPoolExecutor):
   While Apache Spark achieves *data parallelism* across distributed worker
   processes (distributed memory), Python's ThreadPoolExecutor achieves
   *task parallelism* within a single shared-memory address space.
   - All 4 threads concurrently access the loaded dataset without data replication
     or IPC (Inter-Process Communication) serialization overhead.
   - 4 independent analytical tasks are scheduled across 4 worker threads:
       * Thread 1: Volatility Analysis (Std Dev of Pct_Change per symbol)
       * Thread 2: Anomaly Frequency Aggregation (Anomaly count per symbol)
       * Thread 3: Extreme Value Search - Top 5 Price Drops (Min Pct_Change)
       * Thread 4: Extreme Value Search - Top 5 Price Spikes (Max Pct_Change)

2. GIL (GLOBAL INTERPRETER LOCK) AND NUMERICAL PERFORMANCE:
   In CPython, pure Python bytecode execution is bound by the GIL. However,
   Pandas and NumPy release the GIL during underlying C-level BLAS/LAPACK array
   computations, matrix aggregations, and chunked vector searches. Consequently,
   multiple threads execute concurrent numerical subroutines with true CPU overlap.

3. PERFORMANCE BENCHMARKING & SPEEDUP ANALYSIS:
   A core requirement of PDS evaluation is comparing execution paradigms:
   - Sequential Execution (Pandas single-thread)
   - Distributed Data Parallelism (PySpark local[4])
   - Multithreaded Task Decomposition (ThreadPoolExecutor 4 threads)
   This script aggregates and displays the unified performance table for your
   lab report.
================================================================================
"""

import os
import json
import time
import threading
import concurrent.futures
import pandas as pd


# -----------------------------------------------------------------------------
# WORKER TASK DEFINITIONS (Executed concurrently across 4 threads)
# -----------------------------------------------------------------------------

def thread1_calculate_volatility(df: pd.DataFrame):
    """
    THREAD 1: Volatility Analysis
    Calculates average volatility (standard deviation of Pct_Change) per symbol.
    """
    thread_name = threading.current_thread().name
    t0 = time.perf_counter()

    # Calculate standard deviation of Pct_Change for each stock symbol
    vol_series = df.groupby('Symbol')['Pct_Change'].std().dropna()
    avg_volatility = vol_series.mean()
    most_volatile = vol_series.nlargest(5)
    least_volatile = vol_series.nsmallest(5)

    elapsed = time.perf_counter() - t0
    return {
        "thread_name": thread_name,
        "task_name": "Average Volatility Analysis (StdDev of Pct_Change)",
        "elapsed": elapsed,
        "avg_volatility": avg_volatility,
        "total_symbols_analyzed": len(vol_series),
        "most_volatile": most_volatile,
        "least_volatile": least_volatile
    }


def thread2_count_anomalies(df: pd.DataFrame):
    """
    THREAD 2: Anomaly Aggregator
    Counts total anomalies per symbol.
    """
    thread_name = threading.current_thread().name
    t0 = time.perf_counter()

    # If dataset has Is_Anomaly flag with mixed values, filter; otherwise all rows are anomalies
    if 'Is_Anomaly' in df.columns and not df['Is_Anomaly'].all():
        anomaly_subset = df[df['Is_Anomaly'] == True]
    else:
        anomaly_subset = df

    anomaly_counts = anomaly_subset.groupby('Symbol').size().sort_values(ascending=False)
    total_anomalies = len(anomaly_subset)
    top_anomalous = anomaly_counts.head(5)
    lowest_anomalous = anomaly_counts.tail(5)

    elapsed = time.perf_counter() - t0
    return {
        "thread_name": thread_name,
        "task_name": "Anomaly Frequency Aggregator",
        "elapsed": elapsed,
        "total_anomalies": total_anomalies,
        "top_anomalous": top_anomalous,
        "lowest_anomalous": lowest_anomalous
    }


def thread3_biggest_drops(df: pd.DataFrame):
    """
    THREAD 3: Extreme Value Search - Price Drops
    Finds the top 5 biggest price drops (lowest Pct_Change).
    """
    thread_name = threading.current_thread().name
    t0 = time.perf_counter()

    cols_to_show = ['Date', 'Symbol', 'Name', 'Close', 'Prev_Close', 'Pct_Change']
    available_cols = [c for c in cols_to_show if c in df.columns]
    drops = df.nsmallest(5, 'Pct_Change')[available_cols]

    elapsed = time.perf_counter() - t0
    return {
        "thread_name": thread_name,
        "task_name": "Top 5 Biggest Price Drops (Flash Drops)",
        "elapsed": elapsed,
        "drops_df": drops
    }


def thread4_biggest_spikes(df: pd.DataFrame):
    """
    THREAD 4: Extreme Value Search - Price Spikes
    Finds the top 5 biggest price spikes (highest Pct_Change).
    """
    thread_name = threading.current_thread().name
    t0 = time.perf_counter()

    cols_to_show = ['Date', 'Symbol', 'Name', 'Close', 'Prev_Close', 'Pct_Change']
    available_cols = [c for c in cols_to_show if c in df.columns]
    spikes = df.nlargest(5, 'Pct_Change')[available_cols]

    elapsed = time.perf_counter() - t0
    return {
        "thread_name": thread_name,
        "task_name": "Top 5 Biggest Price Spikes (Market Surges)",
        "elapsed": elapsed,
        "spikes_df": spikes
    }


# -----------------------------------------------------------------------------
# MAIN CONCURRENT EXECUTION ROUTINE
# -----------------------------------------------------------------------------

def run_multithread_analysis():
    print("=" * 80)
    print("STEP 3: MULTITHREADED ANALYSIS (CONCURRENT.FUTURES.THREADPOOLEXECUTOR)")
    print("=" * 80)

    input_path = "spark_anomalies.csv"
    times_file = "execution_times.json"

    # Fallback to sequential anomalies if spark_anomalies.csv isn't found
    if not os.path.exists(input_path):
        if os.path.exists("sequential_anomalies.csv"):
            input_path = "sequential_anomalies.csv"
            print(f"[!] Warning: 'spark_anomalies.csv' not found. Falling back to '{input_path}'.")
        else:
            raise FileNotFoundError(
                "Neither 'spark_anomalies.csv' nor 'sequential_anomalies.csv' found! "
                "Please run 2_spark_analysis.py or 1_sequential_baseline.py first."
            )

    print(f"[*] Reading anomaly dataset: '{input_path}' ...")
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
            'Volume': float,
            'Pct_Change': float
        }
    )
    print(f"    -> Anomaly records loaded into shared memory: {len(df):,}")

    # -------------------------------------------------------------------------
    # TIMING COMMENCES: Measuring concurrent task execution across 4 threads
    # -------------------------------------------------------------------------
    start_time = time.perf_counter()

    print("[*] [PDS Concept: Task-Parallel Thread Pool] Initializing ThreadPoolExecutor(max_workers=4) ...")
    results = {}

    with concurrent.futures.ThreadPoolExecutor(max_workers=4, thread_name_prefix="PDS-Worker") as executor:
        # Submit the 4 analytical tasks concurrently
        future_vol = executor.submit(thread1_calculate_volatility, df)
        future_cnt = executor.submit(thread2_count_anomalies, df)
        future_drop = executor.submit(thread3_biggest_drops, df)
        future_spk = executor.submit(thread4_biggest_spikes, df)

        # Await results as futures complete
        results["volatility"] = future_vol.result()
        results["anomaly_counts"] = future_cnt.result()
        results["drops"] = future_drop.result()
        results["spikes"] = future_spk.result()

    end_time = time.perf_counter()
    multithread_time = end_time - start_time

    # Persist multithreading execution time
    timing_data = {}
    if os.path.exists(times_file):
        try:
            with open(times_file, "r") as f:
                timing_data = json.load(f)
        except Exception:
            timing_data = {}
    timing_data["multithread_seconds"] = round(multithread_time, 4)
    timing_data["multithread_records"] = len(df)
    with open(times_file, "w") as f:
        json.dump(timing_data, f, indent=4)

    # -------------------------------------------------------------------------
    # DISPLAY THREAD RESULTS CLEARLY WITH THREAD NAMES
    # -------------------------------------------------------------------------
    print("\n" + "=" * 80)
    print("CONCURRENT THREAD RESULTS SUMMARY")
    print("=" * 80)

    # Thread 1 Results
    res_vol = results["volatility"]
    print(f"\n>>> [{res_vol['thread_name']}] - {res_vol['task_name']}")
    print(f"    Task Execution Time : {res_vol['elapsed']:.4f} seconds")
    print(f"    Total Symbols       : {res_vol['total_symbols_analyzed']}")
    print(f"    Overall Average Volatility (StdDev of Pct_Change): {res_vol['avg_volatility']:.2f}%")
    print("    Top 3 Most Volatile Symbols in Anomalies:")
    for sym, val in res_vol['most_volatile'].head(3).items():
        print(f"      * {sym}: {val:.2f}% std dev")
    print("    Top 3 Least Volatile Symbols in Anomalies:")
    for sym, val in res_vol['least_volatile'].head(3).items():
        print(f"      * {sym}: {val:.2f}% std dev")

    # Thread 2 Results
    res_cnt = results["anomaly_counts"]
    print(f"\n>>> [{res_cnt['thread_name']}] - {res_cnt['task_name']}")
    print(f"    Task Execution Time : {res_cnt['elapsed']:.4f} seconds")
    print(f"    Total Anomalies     : {res_cnt['total_anomalies']:,}")
    print("    Top 5 Stocks by Anomaly Frequency:")
    for sym, count in res_cnt['top_anomalous'].items():
        print(f"      * {sym:<6}: {count:,} anomalies")
    print("    Stocks with Fewest Anomalies:")
    for sym, count in res_cnt['lowest_anomalous'].items():
        print(f"      * {sym:<6}: {count:,} anomalies")

    # Thread 3 Results
    res_drop = results["drops"]
    print(f"\n>>> [{res_drop['thread_name']}] - {res_drop['task_name']}")
    print(f"    Task Execution Time : {res_drop['elapsed']:.4f} seconds")
    print("    Ranked Top 5 Biggest Price Drops:")
    drops_table = res_drop['drops_df'].copy()
    drops_table['Pct_Change'] = drops_table['Pct_Change'].apply(lambda x: f"{x:.2f}%")
    drops_table['Close'] = drops_table['Close'].apply(lambda x: f"${x:.2f}")
    if 'Prev_Close' in drops_table.columns:
        drops_table['Prev_Close'] = drops_table['Prev_Close'].apply(lambda x: f"${x:.2f}")
    print(drops_table.to_string(index=False))

    # Thread 4 Results
    res_spk = results["spikes"]
    print(f"\n>>> [{res_spk['thread_name']}] - {res_spk['task_name']}")
    print(f"    Task Execution Time : {res_spk['elapsed']:.4f} seconds")
    print("    Ranked Top 5 Biggest Price Spikes:")
    spikes_table = res_spk['spikes_df'].copy()
    spikes_table['Pct_Change'] = spikes_table['Pct_Change'].apply(lambda x: f"+{x:.2f}%")
    spikes_table['Close'] = spikes_table['Close'].apply(lambda x: f"${x:.2f}")
    if 'Prev_Close' in spikes_table.columns:
        spikes_table['Prev_Close'] = spikes_table['Prev_Close'].apply(lambda x: f"${x:.2f}")
    print(spikes_table.to_string(index=False))

    print("\n" + "-" * 80)
    print(f"[+] Total Multithreaded Execution Time: {multithread_time:.4f} seconds")
    print("-" * 80)

    # -------------------------------------------------------------------------
    # CRITICAL REQUIREMENT 4: FINAL CONSOLIDATED PERFORMANCE SUMMARY TABLE
    # -------------------------------------------------------------------------
    print_final_performance_table(timing_data, multithread_time)

    return multithread_time


def print_final_performance_table(timing_data: dict, multithread_time: float):
    """
    Generates and prints a clean, beautifully formatted benchmark comparison table
    displaying execution times of all 3 computational methods:
    1. Sequential Baseline (Pandas single-threaded)
    2. Distributed Processing (Apache Spark local[4])
    3. Multithreaded Post-Analysis (concurrent.futures ThreadPoolExecutor)
    """
    seq_time = timing_data.get("sequential_seconds", "N/A")
    spark_time = timing_data.get("spark_seconds", "N/A")
    mt_time = round(multithread_time, 4)
    total_records = timing_data.get("sequential_records", timing_data.get("spark_records", 617831))
    anomalies_count = timing_data.get("sequential_anomalies", timing_data.get("spark_anomalies", 27924))

    print("\n" + "=" * 80)
    print("PARALLEL & DISTRIBUTED SYSTEMS (PDS) - CONSOLIDATED PERFORMANCE REPORT")
    print("Topic 5: Stock Market Data Analysis and Anomaly Detection")
    print("=" * 80)

    # Calculate Speedup and Throughput if sequential and spark times are available
    speedup_spark_str = "N/A"
    spark_tp_str = "N/A"
    seq_tp_str = "N/A"

    if isinstance(seq_time, (int, float)) and seq_time > 0:
        seq_tp_str = f"{total_records / seq_time:,.0f} rows/s"

    if isinstance(spark_time, (int, float)) and spark_time > 0:
        spark_tp_str = f"{total_records / spark_time:,.0f} rows/s"
        if isinstance(seq_time, (int, float)):
            speedup = seq_time / spark_time
            speedup_spark_str = f"{speedup:.2f}x"

    # Markdown Table for direct copy-pasting into lab report
    print("\n[+] PERFORMANCE COMPARISON TABLE (COPY-PASTE READY FOR LAB REPORT):")
    print("```markdown")
    print("| Method # | Processing Paradigm        | Technology / Concurrency Engine      | Cores/Threads | Input Records | Execution Time (s) | Throughput     |")
    print("|:--------:|:---------------------------|:-------------------------------------|:-------------:|:-------------:|:------------------:|:--------------:|")
    print(f"| Method 1 | Sequential Baseline        | Python 3 + Pandas (Single Core)      |    1 Core     |   {total_records:,}   |      {seq_time if isinstance(seq_time, str) else f'{seq_time:.4f}'} s      | {seq_tp_str:<14} |")
    print(f"| Method 2 | Distributed Processing     | Apache Spark 4 (local[4] Engine)     |    4 Cores    |   {total_records:,}   |      {spark_time if isinstance(spark_time, str) else f'{spark_time:.4f}'} s      | {spark_tp_str:<14} |")
    print(f"| Method 3 | Concurrent Post-Analysis   | ThreadPoolExecutor (Shared Memory)   |   4 Threads   |    {anomalies_count:,}    |      {mt_time:.4f} s      | {anomalies_count / mt_time:,.0f} rows/s |")
    print("```")

    # Analytical PDS Insights
    print("\n[+] PDS ARCHITECTURAL ANALYSIS & INSIGHTS:")
    print(f"    1. Sequential Baseline (Single Core):")
    print(f"       - Processes entire dataset on 1 CPU core without parallel partitioning.")
    print(f"       - Execution Time: {seq_time} s.")
    print(f"    2. Apache Spark (Distributed local[4]):")
    print(f"       - Employs data parallelism via resilient distributed partitions.")
    print(f"       - Window.partitionBy('Symbol') avoids cross-cluster shuffle bottlenecks.")
    print(f"       - Execution Time: {spark_time} s.")
    print(f"    3. ThreadPoolExecutor (Shared Memory Task Concurrency):")
    print(f"       - Concurrently executes 4 analytical subroutines over shared memory.")
    print(f"       - Zero inter-process serialization; underlying NumPy/Pandas subroutines release GIL.")
    print(f"       - Execution Time: {mt_time:.4f} s.")
    print("=" * 80 + "\n")


if __name__ == "__main__":
    run_multithread_analysis()
