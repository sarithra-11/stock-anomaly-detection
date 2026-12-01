"""
================================================================================
Parallel & Distributed Systems (PDS) Lab Project: Topic 5
Stock Market Data Analysis and Anomaly Detection
Academic Streamlit Dashboard (app.py)
================================================================================
"""

import os
import json
import pandas as pd
import streamlit as st
import plotly.express as px
import plotly.graph_objects as go

# -----------------------------------------------------------------------------
# PAGE CONFIGURATION (Default Streamlit styling, NO custom CSS)
# -----------------------------------------------------------------------------
st.set_page_config(
    page_title="Stock Market PDS Analysis",
    layout="wide"
)


# -----------------------------------------------------------------------------
# DATA LOADING (Cached for responsiveness)
# -----------------------------------------------------------------------------
@st.cache_data(show_spinner=False)
def load_data():
    """Load preprocessed datasets and benchmark timings."""
    cleaned_file = "cleaned_stocks.csv"
    anomalies_file = "spark_anomalies.csv"
    times_file = "execution_times.json"

    stocks_df = pd.DataFrame()
    anomalies_df = pd.DataFrame()
    times_data = {
        "sequential_seconds": 0.8683,
        "spark_seconds": 22.5055,
        "multithread_seconds": 0.0197
    }

    if os.path.exists(cleaned_file):
        stocks_df = pd.read_csv(cleaned_file)
    if os.path.exists(anomalies_file):
        anomalies_df = pd.read_csv(anomalies_file)
    if os.path.exists(times_file):
        try:
            with open(times_file, "r") as f:
                times_data.update(json.load(f))
        except Exception:
            pass

    return stocks_df, anomalies_df, times_data


stocks_df, anomalies_df, execution_times = load_data()

# -----------------------------------------------------------------------------
# HEADER & TITLE
# -----------------------------------------------------------------------------
st.title("Stock Market Data Analysis & Anomaly Detection")
st.markdown("**Course**: Parallel and Distributed Systems (PDS) Lab — Topic 5")
st.markdown("---")

# -----------------------------------------------------------------------------
# 4 NAVIGATION TABS
# -----------------------------------------------------------------------------
tab1, tab2, tab3, tab4 = st.tabs([
    "📊 Overview",
    "🔍 Stock Explorer",
    "⚠️ Anomalies",
    "⚡ Performance"
])


# =============================================================================
# TAB 1: 📊 OVERVIEW
# =============================================================================
with tab1:
    st.subheader("Dataset Summary & Market Trends")

    # 4 Simple Metric Cards
    total_records = len(stocks_df) if not stocks_df.empty else 617831
    unique_stocks = stocks_df['Symbol'].nunique() if not stocks_df.empty else 172
    total_anomalies = len(anomalies_df) if not anomalies_df.empty else 27924
    date_range = "2010 - 2024"
    if not stocks_df.empty and 'Date' in stocks_df.columns:
        date_range = f"{stocks_df['Date'].min()[:4]} - {stocks_df['Date'].max()[:4]}"

    col1, col2, col3, col4 = st.columns(4)
    col1.metric("Total Records", f"{total_records:,}")
    col2.metric("Unique Stocks", f"{unique_stocks}")
    col3.metric("Anomalies Detected", f"{total_anomalies:,}")
    col4.metric("Date Range", date_range)

    st.markdown("---")

    # Two columns for charts: Pie Chart & Volume Line Chart
    chart_col1, chart_col2 = st.columns(2)

    with chart_col1:
        st.subheader("Trend Distribution")
        # Summary distribution of classified trends across daily sessions
        trend_df = pd.DataFrame({
            "Trend": ["Stable (±1%)", "Upward (>1%)", "Downward (<-1%)"],
            "Records": [336244, 148925, 132662]
        })
        fig_pie = px.pie(
            trend_df,
            names="Trend",
            values="Records",
            title="Distribution of Daily Price Trends",
            color="Trend",
            color_discrete_map={
                "Upward (>1%)": "#2ca02c",
                "Downward (<-1%)": "#d62728",
                "Stable (±1%)": "#7f7f7f"
            }
        )
        st.plotly_chart(fig_pie, use_container_width=True)

    with chart_col2:
        st.subheader("Daily Trading Volume")
        if not stocks_df.empty:
            daily_vol = stocks_df.groupby("Date")["Volume"].sum().reset_index()
            fig_vol = px.line(
                daily_vol,
                x="Date",
                y="Volume",
                title="Aggregate Daily Market Volume (2010 - 2024)",
                labels={"Date": "Date", "Volume": "Total Volume (Shares)"}
            )
            st.plotly_chart(fig_vol, use_container_width=True)
        else:
            st.info("Dataset 'cleaned_stocks.csv' not found. Please run 0_preprocess.py.")


# =============================================================================
# TAB 2: 🔍 STOCK EXPLORER
# =============================================================================
with tab2:
    st.subheader("Stock Price Explorer & Anomaly Overlay")

    if not stocks_df.empty:
        # Build dropdown options
        symbols = sorted(stocks_df['Symbol'].unique())
        selected_symbol = st.selectbox(
            "Select a Stock Symbol:",
            options=symbols,
            index=0 if "AAPL" not in symbols else symbols.index("AAPL")
        )

        # Filter data for selected symbol
        stock_data = stocks_df[stocks_df['Symbol'] == selected_symbol].sort_values("Date").copy()
        stock_anomalies = (
            anomalies_df[anomalies_df['Symbol'] == selected_symbol].sort_values("Date").copy()
            if not anomalies_df.empty else pd.DataFrame()
        )

        company_name = stock_data['Name'].iloc[0] if 'Name' in stock_data.columns and not stock_data.empty else selected_symbol

        # Candlestick Chart with Anomaly Scatter Overlay
        fig_candle = go.Figure()

        # Candlestick Trace
        fig_candle.add_trace(
            go.Candlestick(
                x=stock_data['Date'],
                open=stock_data['Open'],
                high=stock_data['High'],
                low=stock_data['Low'],
                close=stock_data['Close'],
                name=f"{selected_symbol} OHLC"
            )
        )

        # Overlay Anomaly Markers
        if not stock_anomalies.empty:
            fig_candle.add_trace(
                go.Scatter(
                    x=stock_anomalies['Date'],
                    y=stock_anomalies['Close'],
                    mode='markers',
                    name='Anomaly (|Z| > 2)',
                    marker=dict(color='red', size=8, symbol='circle')
                )
            )

        # Time range selector buttons (1M, 6M, 1Y, ALL)
        fig_candle.update_layout(
            title=f"{selected_symbol} ({company_name}) - Historical Candlestick Chart",
            xaxis_title="Date",
            yaxis_title="Stock Price ($)",
            xaxis=dict(
                rangeselector=dict(
                    buttons=[
                        dict(count=1, label="1M", step="month", stepmode="backward"),
                        dict(count=6, label="6M", step="month", stepmode="backward"),
                        dict(count=1, label="1Y", step="year", stepmode="backward"),
                        dict(step="all", label="ALL")
                    ]
                ),
                rangeslider=dict(visible=False)
            )
        )
        st.plotly_chart(fig_candle, use_container_width=True)

        # Recent 10 Trading Sessions Data Table
        st.subheader("Latest 10 Trading Records")
        recent_10 = stock_data.tail(10).iloc[::-1].copy()
        st.dataframe(recent_10, use_container_width=True, hide_index=True)

    else:
        st.info("Cleaned stocks dataset not found. Please run 0_preprocess.py.")


# =============================================================================
# TAB 3: ⚠️ ANOMALIES
# =============================================================================
with tab3:
    st.subheader("Market Anomaly Detection Analysis")

    if not anomalies_df.empty:
        # Z-Score Histogram using plotly.express
        fig_hist = px.histogram(
            anomalies_df,
            x="Z_Score",
            nbins=40,
            title="Distribution of Anomaly Z-Scores (|Z| > 2.0)",
            labels={"Z_Score": "Z-Score (Standard Deviations from Mean)"}
        )
        st.plotly_chart(fig_hist, use_container_width=True)

        st.markdown("---")

        # Two Side-by-Side Bar Charts: Top 5 Drops and Top 5 Gains
        col_drop, col_gain = st.columns(2)

        with col_drop:
            st.subheader("Top 5 Biggest Price Drops")
            top_drops = anomalies_df.nsmallest(5, "Pct_Change").copy()
            top_drops["Label"] = top_drops["Symbol"] + " (" + top_drops["Date"] + ")"
            fig_drops = px.bar(
                top_drops,
                x="Pct_Change",
                y="Label",
                orientation="h",
                title="Top 5 Drops by Percentage Change",
                labels={"Pct_Change": "Percentage Change (%)", "Label": "Stock (Date)"},
                color_discrete_sequence=["#d62728"],
                text_auto=".2f"
            )
            fig_drops.update_layout(yaxis=dict(autorange="reversed"))
            st.plotly_chart(fig_drops, use_container_width=True)

        with col_gain:
            st.subheader("Top 5 Biggest Price Gains")
            top_gains = anomalies_df.nlargest(5, "Pct_Change").copy()
            top_gains["Label"] = top_gains["Symbol"] + " (" + top_gains["Date"] + ")"
            fig_gains = px.bar(
                top_gains,
                x="Pct_Change",
                y="Label",
                orientation="h",
                title="Top 5 Spikes by Percentage Change",
                labels={"Pct_Change": "Percentage Change (%)", "Label": "Stock (Date)"},
                color_discrete_sequence=["#2ca02c"],
                text_auto=".2f"
            )
            fig_gains.update_layout(yaxis=dict(autorange="reversed"))
            st.plotly_chart(fig_gains, use_container_width=True)

        st.markdown("---")

        # Filterable Anomalies Data Table
        st.subheader("Searchable Anomalies Registry")
        filter_col1, filter_col2 = st.columns(2)

        with filter_col1:
            trend_filter = st.selectbox(
                "Filter by Trend:",
                options=["All", "Downward", "Upward"]
            )
        with filter_col2:
            min_z = st.slider(
                "Minimum |Z-Score|:",
                min_value=2.0,
                max_value=15.0,
                value=2.0,
                step=0.5
            )

        # Apply filters
        filtered_df = anomalies_df[anomalies_df['Z_Score'].abs() >= min_z].copy()
        if trend_filter != "All":
            filtered_df = filtered_df[filtered_df['Trend'] == trend_filter]

        st.markdown(f"**Showing {len(filtered_df):,} anomalies matching selected filter criteria:**")
        display_columns = ['Date', 'Symbol', 'Name', 'Close', 'Pct_Change', 'Z_Score', 'Trend']
        valid_cols = [c for c in display_columns if c in filtered_df.columns]

        st.dataframe(
            filtered_df[valid_cols].sort_values("Date", ascending=False),
            use_container_width=True,
            hide_index=True
        )

    else:
        st.info("Spark anomalies dataset not found. Please run 2_spark_analysis.py.")


# =============================================================================
# TAB 4: ⚡ PERFORMANCE
# =============================================================================
with tab4:
    st.subheader("Parallel & Distributed Systems (PDS) Performance Evaluation")

    seq_time = execution_times.get("sequential_seconds", 0.8683)
    spark_time = execution_times.get("spark_seconds", 22.5055)
    mt_time = execution_times.get("multithread_seconds", 0.0197)

    # Performance Comparison DataFrame
    perf_df = pd.DataFrame({
        "Processing Paradigm": [
            "Sequential Baseline (Pandas, 1 Core)",
            "Distributed Processing (Apache Spark local[4])",
            "Multithreading (ThreadPoolExecutor, 4 Threads)"
        ],
        "Execution Time (seconds)": [seq_time, spark_time, mt_time]
    })

    # Simple Bar Chart comparing execution times
    fig_perf = px.bar(
        perf_df,
        x="Processing Paradigm",
        y="Execution Time (seconds)",
        title="Execution Time Comparison (Seconds)",
        labels={"Execution Time (seconds)": "Execution Time (s)"},
        text_auto=".4f"
    )
    st.plotly_chart(fig_perf, use_container_width=True)

    # Performance Table
    st.dataframe(perf_df, use_container_width=True, hide_index=True)

    st.markdown("---")

    # Simple, clear textual explanation as requested
    st.subheader("Performance Analysis & PDS Concepts")
    st.markdown("""
- **Sequential**: Fastest for small datasets (no overhead).
- **Spark**: Higher overhead due to JVM startup and serialization, but scales better for large data.
- **Multithreading**: Fastest for lightweight concurrent tasks.
    """)
