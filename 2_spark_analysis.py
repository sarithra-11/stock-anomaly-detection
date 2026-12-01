"""
================================================================================
PARALLEL & DISTRIBUTED SYSTEMS (PDS) LAB PROJECT - TOPIC 5
Stock Market Data Analysis and Anomaly Detection
File 3: 2_spark_analysis.py
================================================================================

PDS CONCEPT EXPLANATION:
------------------------
1. APACHE SPARK DISTRIBUTED COMPUTING ARCHITECTURE:
   Apache Spark is an industry-standard unified analytics engine for large-scale
   distributed data processing. In this script, Spark is configured in local
   cluster mode with master("local[4]"):
   - 'local[4]' allocates 4 distinct worker threads/cores to act as executors.
   - The Spark Driver coordinates job execution, constructs Directed Acyclic
     Graphs (DAGs), and schedules stages and tasks across executor cores.

2. DISTRIBUTED DATA PARTITIONING & WINDOW FUNCTIONS:
   - Data is partitioned across executor slots by 'Symbol' (hash partitioning).
   - Window.partitionBy("Symbol").orderBy("Date") ensures that rows sharing the
     same symbol reside in the same executor partition, enabling localized,
     in-memory sliding window computations (lag, cumulative statistics) without
     unnecessary cross-node network shuffles.

3. LAZY EVALUATION & CATALYST QUERY OPTIMIZER:
   - Transformations (select, withColumn, filter, lag, when) are lazily evaluated.
   - Spark builds a logical plan and optimizes it using the Catalyst Optimizer
     (pushing down predicates, combining projections) before executing physical
     stages only when an action (count, write, or collect) is triggered.

4. RESILIENT DISTRIBUTED DATASETS (RDDs / DATAFRAMES):
   - Fault tolerance is guaranteed through lineage graphs. If a partition fails
     during execution, Spark can reconstruct only that lost partition.
================================================================================
"""

import os
import json
import time
from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.window import Window
from pyspark.sql.types import (
    StructType, StructField, StringType, DoubleType
)


def run_spark_analysis():
    print("=" * 70)
    print("STEP 2: DISTRIBUTED ANALYSIS WITH APACHE SPARK (local[4])")
    print("=" * 70)

    input_path = "cleaned_stocks.csv"
    output_path = "spark_anomalies.csv"
    times_file = "execution_times.json"

    if not os.path.exists(input_path):
        raise FileNotFoundError(f"Cleaned stocks file not found: {input_path}. Run 0_preprocess.py first!")

    # -------------------------------------------------------------------------
    # TIMING COMMENCES: Measuring Spark session creation, DAG execution & I/O
    # -------------------------------------------------------------------------
    start_time = time.perf_counter()

    # 1. Initialize local PySpark session with 4 worker cores
    print("[*] [PDS Concept: Master-Worker Topology] Initializing SparkSession with master('local[4]') ...")
    spark = SparkSession.builder \
        .appName("StockAnalysis") \
        .master("local[4]") \
        .config("spark.driver.memory", "4g") \
        .config("spark.sql.shuffle.partitions", "4") \
        .config("spark.ui.showConsoleProgress", "false") \
        .getOrCreate()

    # Set log level to WARN to reduce verbose console output
    spark.sparkContext.setLogLevel("WARN")

    # 2. Define schema explicitly to avoid extra schema inference scans
    schema = StructType([
        StructField("Date", StringType(), False),
        StructField("Symbol", StringType(), False),
        StructField("Name", StringType(), True),
        StructField("Open", DoubleType(), True),
        StructField("High", DoubleType(), True),
        StructField("Low", DoubleType(), True),
        StructField("Close", DoubleType(), True),
        StructField("Volume", DoubleType(), True)
    ])

    print(f"[*] [PDS Concept: Distributed Ingestion] Reading '{input_path}' into Spark DataFrame ...")
    df = spark.read.csv(input_path, header=True, schema=schema)
    total_records = df.count()
    print(f"    -> Records loaded into distributed DataFrame: {total_records:,}")

    # 3. Distributed Windowing: Partition by Symbol, Order by Date
    print("[*] [PDS Concept: Distributed Window Partitioning] Defining sliding time-series window ...")
    w_time = Window.partitionBy("Symbol").orderBy("Date")

    # Calculate Prev_Close (lag), Price_Change, Pct_Change
    df = df.withColumn("Prev_Close", F.lag("Close", 1).over(w_time))
    df = df.withColumn("Price_Change", F.col("Close") - F.col("Prev_Close"))
    df = df.withColumn(
        "Pct_Change",
        ((F.col("Close") - F.col("Prev_Close")) / F.col("Prev_Close")) * 100.0
    )

    # 4. Classify Trend using pyspark.sql.functions.when
    print("[*] Classifying trend using Spark conditional expressions (when / otherwise) ...")
    df = df.withColumn(
        "Trend",
        F.when(F.col("Pct_Change") > 1.0, "Upward")
         .when(F.col("Pct_Change") < -1.0, "Downward")
         .otherwise("Stable")
    )

    # 5. Calculate mean and standard deviation of Pct_Change per symbol using Window
    print("[*] [PDS Concept: Partition-Level Aggregations] Calculating Symbol Mean and StdDev ...")
    w_symbol = Window.partitionBy("Symbol")
    df = df.withColumn("Mean_Pct_Change", F.avg("Pct_Change").over(w_symbol))
    df = df.withColumn("Std_Pct_Change", F.stddev("Pct_Change").over(w_symbol))

    # 6. Calculate Z-Score = (Pct_Change - mean) / std
    print("[*] Calculating distributed Z-Score outlier metrics ...")
    df = df.withColumn(
        "Z_Score",
        (F.col("Pct_Change") - F.col("Mean_Pct_Change")) / F.col("Std_Pct_Change")
    )

    # 7. Flag anomalies where abs(Z_Score) > 2
    print("[*] Flagging anomalies (|Z_Score| > 2.0) across distributed partitions ...")
    df = df.withColumn("Is_Anomaly", F.abs(F.col("Z_Score")) > 2.0)

    # 8. Filter anomaly records
    anomalies_spark_df = df.filter(F.col("Is_Anomaly") == True)
    anomalies_count = anomalies_spark_df.count()
    print(f"    -> Anomalies detected: {anomalies_count:,}")

    # 9. Save anomaly results to 'spark_anomalies.csv'
    # PDS Architecture Note: In distributed clusters, writing to a single CSV via Hadoop
    # requires winutils.exe on Windows. Converting the filtered anomaly dataset to a Pandas
    # DataFrame ensures reliable, single-file CSV export without external Hadoop binary issues.
    print(f"[*] [PDS Concept: Driver Gathering & File I/O] Saving results to '{output_path}' ...")
    anomalies_pdf = anomalies_spark_df.toPandas()
    anomalies_pdf.to_csv(output_path, index=False)

    # 10. Stop the Spark session to release cluster / executor resources
    print("[*] [PDS Concept: Cluster Resource Teardown] Stopping SparkSession ...")
    spark.stop()

    # -------------------------------------------------------------------------
    # TIMING ENDS: Stop Spark benchmark clock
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
    timing_data["spark_seconds"] = round(execution_time, 4)
    timing_data["spark_records"] = total_records
    timing_data["spark_anomalies"] = anomalies_count
    with open(times_file, "w") as f:
        json.dump(timing_data, f, indent=4)

    # Summary Output
    print("-" * 70)
    print("[+] SPARK DISTRIBUTED EXECUTION SUMMARY:")
    print(f"    -> Master Configuration    : local[4] (4 worker execution cores)")
    print(f"    -> Total Records Processed : {total_records:,}")
    print(f"    -> Anomalies Detected      : {anomalies_count:,} ({anomalies_count/total_records*100:.2f}% of data)")
    print(f"    -> Output File Created     : {output_path}")
    print(f"    -> Execution Time          : {execution_time:.4f} seconds")
    print(f"    -> Spark Throughput        : {total_records / execution_time:,.0f} rows/sec")
    print("=" * 70 + "\n")

    return execution_time


if __name__ == "__main__":
    run_spark_analysis()
